// Crisp Low-Res Pixel-Art Isometric Park Diorama for Oozepark.
// Renders onto a fixed 384x156 pixel buffer scaled with image-rendering: pixelated
// for authentic 1993 DinoPark Tycoon / Kairosoft / GBA pixel-art charm.

import { SPECIES_BY_ID, RARITY_BY_ID } from '../data/slimes.js';
import { HABITAT_BY_ID } from '../data/habitats.js';
import { evaluateParkEconomy } from '../sim/park.js';

const PIXEL_W = 384;
const PIXEL_H = 156;
const TILE_W = 20;
const TILE_H = 10;
const ORIGIN_X = 192;
const ORIGIN_Y = 14;

function isoToPx(gx, gy) {
  return {
    x: Math.round(ORIGIN_X + (gx - gy) * (TILE_W / 2)),
    y: Math.round(ORIGIN_Y + (gx + gy) * (TILE_H / 2)),
  };
}

function pxToIso(sx, sy) {
  const dx = sx - ORIGIN_X;
  const dy = sy - ORIGIN_Y;
  return {
    gx: (dx / (TILE_W / 2) + dy / (TILE_H / 2)) / 2,
    gy: (dy / (TILE_H / 2) - dx / (TILE_W / 2)) / 2,
  };
}

const PEN_LAYOUT = [
  { id: 'meadow', x: 1, y: 1, w: 5, h: 4 },
  { id: 'tidepool', x: 8, y: 1, w: 5, h: 4 },
  { id: 'geothermal', x: 1, y: 7, w: 5, h: 4 },
  { id: 'cavern', x: 8, y: 7, w: 5, h: 4 },
];

const PATH_LOOP = [
  { x: 6.5, y: 12.1 },
  { x: 6.5, y: 6.1 },
  { x: 1.8, y: 5.8 },
  { x: 6.5, y: 5.8 },
  { x: 6.5, y: 1.6 },
  { x: 7.5, y: 5.8 },
  { x: 12.2, y: 5.8 },
  { x: 7.5, y: 6.1 },
  { x: 7.5, y: 11.4 },
];

const VISITOR_COLORS = ['#d94e41', '#3468c4', '#e8a832', '#8254bf', '#2f915e', '#d96ca2', '#3a91a3'];

function drawDiamond(ctx, gx, gy, gw, gh, fill, stroke = null) {
  const p0 = isoToPx(gx, gy);
  const p1 = isoToPx(gx + gw, gy);
  const p2 = isoToPx(gx + gw, gy + gh);
  const p3 = isoToPx(gx, gy + gh);

  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.lineTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.lineTo(p3.x, p3.y);
  ctx.closePath();

  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function drawPixelFenceWall(ctx, x1, y1, x2, y2, fenceLevel) {
  const p1 = isoToPx(x1, y1);
  const p2 = isoToPx(x2, y2);
  const h = fenceLevel >= 3 ? 8 : fenceLevel === 2 ? 6 : 5;

  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.lineTo(p2.x, p2.y - h);
  ctx.lineTo(p1.x, p1.y - h);
  ctx.closePath();

  if (fenceLevel >= 3) {
    ctx.fillStyle = 'rgba(204, 240, 255, 0.52)';
    ctx.fill();
    ctx.strokeStyle = '#c4831f';
    ctx.lineWidth = 1;
    ctx.stroke();
  } else if (fenceLevel === 2) {
    ctx.fillStyle = 'rgba(255, 252, 244, 0.8)';
    ctx.fill();
    ctx.strokeStyle = '#a69883';
    ctx.lineWidth = 1;
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(176, 126, 76, 0.68)';
    ctx.fill();
    ctx.strokeStyle = '#7a4f28';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Crisp 1px pixel fence posts
  const steps = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1)));
  ctx.fillStyle = fenceLevel >= 3 ? '#a66a12' : fenceLevel === 2 ? '#8f816d' : '#66401e';
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const px = Math.round(p1.x + (p2.x - p1.x) * t);
    const py = Math.round(p1.y + (p2.y - p1.y) * t);
    ctx.fillRect(px, py - h - 1, 1, h + 1);
  }
}

function drawPixelDecor(ctx, pen, timeSec) {
  const cx = pen.x + pen.w / 2;
  const cy = pen.y + pen.h / 2;

  if (pen.id === 'meadow') {
    // Pixel pond
    const pond = isoToPx(pen.x + 1.5, pen.y + 1.5);
    ctx.fillStyle = '#7ccde8';
    ctx.fillRect(pond.x - 8, pond.y - 3, 16, 6);
    ctx.fillRect(pond.x - 6, pond.y - 4, 12, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(pond.x - 4, pond.y - 2, 3, 1);

    // Pixel tree in back corner
    const tree = isoToPx(pen.x + 4.1, pen.y + 1.0);
    ctx.fillStyle = '#78502d';
    ctx.fillRect(tree.x - 1, tree.y - 6, 2, 6);
    ctx.fillStyle = '#3b8747';
    ctx.fillRect(tree.x - 5, tree.y - 12, 10, 6);
    ctx.fillRect(tree.x - 4, tree.y - 14, 8, 2);
    ctx.fillStyle = '#62b86c';
    ctx.fillRect(tree.x - 3, tree.y - 13, 5, 3);

    // Pixel wildflowers
    const flowers = [
      [pen.x + 1.0, pen.y + 3.2, '#ff8fab'],
      [pen.x + 3.6, pen.y + 3.2, '#ffe066'],
      [pen.x + 2.8, pen.y + 0.9, '#ffffff'],
    ];
    for (const [fx, fy, col] of flowers) {
      const fp = isoToPx(fx, fy);
      ctx.fillStyle = col;
      ctx.fillRect(fp.x, fp.y, 2, 2);
    }
  } else if (pen.id === 'tidepool') {
    const pool = isoToPx(cx, cy);
    ctx.fillStyle = '#67c3df';
    ctx.fillRect(pool.x - 16, pool.y - 5, 32, 10);
    ctx.fillRect(pool.x - 12, pool.y - 7, 24, 14);
    const shimmer = Math.floor(timeSec * 2) % 2;
    ctx.fillStyle = '#d9f6ff';
    ctx.fillRect(pool.x - 8 + shimmer * 2, pool.y - 2, 6, 1);
    ctx.fillRect(pool.x + 2 - shimmer * 2, pool.y + 2, 7, 1);

    const rock = isoToPx(pen.x + 1.2, pen.y + 1.2);
    ctx.fillStyle = '#b5a793';
    ctx.fillRect(rock.x - 4, rock.y - 2, 8, 4);
    ctx.fillStyle = '#d9ccb8';
    ctx.fillRect(rock.x - 3, rock.y - 3, 6, 2);
  } else if (pen.id === 'geothermal') {
    const pool = isoToPx(cx, cy);
    ctx.fillStyle = '#73cbd0';
    ctx.fillRect(pool.x - 13, pool.y - 4, 26, 8);
    ctx.fillRect(pool.x - 10, pool.y - 6, 20, 12);

    const rock = isoToPx(pen.x + 1.2, pen.y + 1.2);
    ctx.fillStyle = '#7d5b49';
    ctx.fillRect(rock.x - 5, rock.y - 4, 10, 5);
    ctx.fillRect(rock.x - 3, rock.y - 7, 6, 3);

    // Rising pixel steam puffs
    const frame = Math.floor(timeSec * 3) % 6;
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(pool.x - 5, pool.y - 4 - frame * 2, 3, 2);
    ctx.fillRect(pool.x + 4, pool.y - 2 - ((frame + 3) % 6) * 2, 3, 2);
  } else {
    const crystals = [
      [pen.x + 1.2, pen.y + 1.2, '#9a82de', 8],
      [pen.x + 4.0, pen.y + 1.2, '#6cd1ca', 7],
      [pen.x + 1.2, pen.y + 3.1, '#c98be0', 5],
    ];
    for (const [qx, qy, col, qh] of crystals) {
      const p = isoToPx(qx, qy);
      ctx.fillStyle = col;
      ctx.fillRect(p.x - 2, p.y - qh, 4, qh);
      ctx.fillRect(p.x - 1, p.y - qh - 2, 2, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(p.x - 1, p.y - qh, 1, 2);
    }
  }
}

function drawPixelFountain(ctx, timeSec) {
  const c = isoToPx(7, 6);
  ctx.fillStyle = '#bfb6a6';
  ctx.fillRect(c.x - 11, c.y - 4, 22, 9);
  ctx.fillRect(c.x - 9, c.y - 5, 18, 11);
  ctx.fillStyle = '#67c3df';
  ctx.fillRect(c.x - 9, c.y - 3, 18, 7);

  // Golden Pixel Slime Statue
  ctx.fillStyle = '#c4831f';
  ctx.fillRect(c.x - 4, c.y - 6, 8, 6);
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(c.x - 3, c.y - 7, 6, 5);

  // Animated water sparkle pixels
  const f = Math.floor(timeSec * 4) % 2;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(c.x - 4 - f, c.y - 9 + f, 1, 1);
  ctx.fillRect(c.x + 3 + f, c.y - 9 + f, 1, 1);
  ctx.fillRect(c.x, c.y - 10 + f, 1, 2);
}

function drawPixelBuilding(ctx, gx, gy, roofColor, roofDark, label) {
  const p = isoToPx(gx, gy);
  // Crisp pixel cottage / booth
  ctx.fillStyle = '#4b3b2c';
  ctx.fillRect(p.x - 10, p.y - 10, 20, 11);
  ctx.fillStyle = '#faf2e1';
  ctx.fillRect(p.x - 9, p.y - 9, 18, 9);
  // Door & window
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(p.x - 2, p.y - 5, 4, 5);
  ctx.fillStyle = '#8ad3eb';
  ctx.fillRect(p.x + 4, p.y - 7, 3, 3);
  ctx.fillRect(p.x - 7, p.y - 7, 3, 3);

  // Stepped pixel roof
  ctx.fillStyle = roofDark;
  ctx.fillRect(p.x - 11, p.y - 12, 22, 3);
  ctx.fillStyle = roofColor;
  ctx.fillRect(p.x - 9, p.y - 15, 18, 4);
  ctx.fillRect(p.x - 6, p.y - 17, 12, 2);

  if (label) {
    ctx.fillStyle = '#2b2118';
    ctx.font = 'bold 6px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, p.x, p.y + 7);
  }
}

function drawPixelSlime(ctx, sx, sy, slime, timeSec, phase) {
  const sp = SPECIES_BY_ID[slime.speciesId] || SPECIES_BY_ID.dewdrop;
  const rar = RARITY_BY_ID[slime.rarityId] || RARITY_BY_ID.common;
  const hop = Math.round(Math.abs(Math.sin(timeSec * 2.8 + phase)) * 3);
  const x = Math.round(sx);
  const y = Math.round(sy);
  const by = y - hop;

  // 1px contact shadow
  ctx.fillStyle = 'rgba(43, 33, 24, 0.32)';
  ctx.fillRect(x - 4, y + 1, 8, 2);

  // Rarity pixel sparkles
  if (rar.rank >= 2 && Math.floor(timeSec * 3 + phase) % 2 === 0) {
    ctx.fillStyle = rar.rank >= 4 ? '#f5b83d' : rar.rank === 3 ? '#c074f0' : '#4f78f0';
    ctx.fillRect(x - 6, by - 9, 1, 1);
    ctx.fillRect(x + 5, by - 8, 1, 1);
  }

  // Pixel slime silhouette (1px dark outline + body)
  ctx.fillStyle = sp.palette.dark;
  ctx.fillRect(x - 5, by - 6, 10, 6);
  ctx.fillRect(x - 4, by - 8, 8, 2);

  ctx.fillStyle = sp.palette.main;
  ctx.fillRect(x - 4, by - 5, 8, 4);
  ctx.fillRect(x - 3, by - 7, 6, 2);

  // Highlight or Honey glaze
  ctx.fillStyle = slime.gelId === 'honey' ? '#f7c454' : sp.palette.light;
  ctx.fillRect(x - 3, by - 7, 4, 1);

  // Species pixel crown
  if (slime.speciesId === 'lotus_pond') {
    ctx.fillStyle = '#f8a5c2';
    ctx.fillRect(x - 2, by - 9, 4, 2);
  } else if (slime.speciesId === 'moss' || slime.speciesId === 'terrarium') {
    ctx.fillStyle = '#3b8c47';
    ctx.fillRect(x - 2, by - 9, 4, 1);
  } else if (slime.speciesId === 'ember' || slime.speciesId === 'magma_glass') {
    ctx.fillStyle = '#ffbe47';
    ctx.fillRect(x - 1, by - 10, 2, 2);
  }

  // Crisp 1px eyes
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(x - 2, by - 4, 1, 1);
  ctx.fillRect(x + 1, by - 4, 1, 1);

  if (slime.escaped) {
    ctx.fillStyle = '#bf4b59';
    ctx.fillRect(x - 12, by - 17, 24, 7);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 5.5px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('!RECALL', x, by - 12);
  }
}

export function createParkCanvasController(canvas, getState, callbacks) {
  canvas.width = PIXEL_W;
  canvas.height = PIXEL_H;
  const ctx = canvas.getContext('2d');
  let hoveredPenId = null;
  let lastParkHour = -1;
  const coinPopups = [];

  const visitors = Array.from({ length: 24 }, (_, idx) => ({
    progress: (idx * 0.37) % PATH_LOOP.length,
    speed: 0.42 + (idx % 5) * 0.07,
    color: VISITOR_COLORS[idx % VISITOR_COLORS.length],
    jitterX: ((idx * 13) % 7 - 3) * 0.08,
    jitterY: ((idx * 17) % 7 - 3) * 0.08,
  }));

  function clientToPixelCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      sx: ((clientX - rect.left) / Math.max(1, rect.width)) * PIXEL_W,
      sy: ((clientY - rect.top) / Math.max(1, rect.height)) * PIXEL_H,
    };
  }

  function hitTestPen(clientX, clientY) {
    const { sx, sy } = clientToPixelCoords(clientX, clientY);
    const { gx, gy } = pxToIso(sx, sy);
    for (const pen of PEN_LAYOUT) {
      if (gx >= pen.x && gx <= pen.x + pen.w && gy >= pen.y && gy <= pen.y + pen.h) {
        return pen.id;
      }
    }
    return null;
  }

  canvas.addEventListener('mousemove', (e) => {
    hoveredPenId = hitTestPen(e.clientX, e.clientY);
    canvas.style.cursor = hoveredPenId ? 'pointer' : 'default';
  });

  canvas.addEventListener('mouseleave', () => {
    hoveredPenId = null;
  });

  canvas.addEventListener('click', (e) => {
    const state = getState();
    const escaped = state.slimes.find((s) => s.escaped);
    if (escaped) {
      const { sx, sy } = clientToPixelCoords(e.clientX, e.clientY);
      const ep = isoToPx(5.8, 10.6);
      if (Math.hypot(sx - ep.x, sy - ep.y) < 16) {
        callbacks.onRecallSlime?.(escaped.id);
        return;
      }
    }
    const penId = hitTestPen(e.clientX, e.clientY);
    if (penId) callbacks.onSelectEnclosure?.(penId);
  });

  let lastFrameMs = performance.now();

  function renderFrame(nowMs) {
    const dt = Math.min(0.1, (nowMs - lastFrameMs) / 1000);
    lastFrameMs = nowMs;
    const timeSec = nowMs / 1000;

    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, PIXEL_W, PIXEL_H);

    // Subtle sunlit retro sky/grass backdrop
    ctx.fillStyle = '#dcecd4';
    ctx.fillRect(0, 0, PIXEL_W, PIXEL_H);

    const state = getState();
    const econ = evaluateParkEconomy(state);

    if (lastParkHour >= 0 && state.stats.parkHours > lastParkHour && econ.netProfit !== 0) {
      const booth = isoToPx(8.5, 11.4);
      coinPopups.push({
        x: booth.x,
        y: booth.y - 14,
        text: `${econ.netProfit >= 0 ? '+' : ''}$${econ.netProfit}`,
        positive: econ.netProfit >= 0,
        age: 0,
      });
    }
    lastParkHour = state.stats.parkHours;

    // 1. Base Isometric Lawn
    drawDiamond(ctx, 0, 0, 14, 13, '#a7d494', '#7fb06b');

    // Retro DinoPark grass pixel speckles
    ctx.fillStyle = '#95c482';
    for (let gx = 0.5; gx < 13.5; gx += 1.5) {
      for (let gy = 0.5; gy < 12.5; gy += 1.5) {
        const sp = isoToPx(gx, gy);
        ctx.fillRect(sp.x, sp.y, 1, 1);
      }
    }

    // 2. Paved Cream Cobblestone Walkways & Central Plaza
    drawDiamond(ctx, 6, 0.5, 2, 12.2, '#ebe0cc', '#d4c4a8');
    drawDiamond(ctx, 0.5, 5, 13, 2, '#ebe0cc', '#d4c4a8');
    drawDiamond(ctx, 5.4, 4.6, 3.2, 2.8, '#f5ecd9', '#d4c4a8');

    // 3. Draw 4 Isometric Fenced Enclosures
    for (const pen of PEN_LAYOUT) {
      const enc = state.enclosures[pen.id];
      const def = HABITAT_BY_ID[pen.id];
      const isHovered = hoveredPenId === pen.id;

      const groundFill = !enc.unlocked
        ? '#cfc7b6'
        : pen.id === 'meadow'
          ? '#8ec97d'
          : pen.id === 'tidepool'
            ? '#addfe8'
            : pen.id === 'geothermal'
              ? '#deb895'
              : '#c9bfe3';

      drawDiamond(ctx, pen.x, pen.y, pen.w, pen.h, groundFill, isHovered ? '#d97a2b' : '#736553');

      if (enc.unlocked) {
        drawPixelFenceWall(ctx, pen.x, pen.y, pen.x + pen.w, pen.y, enc.fenceLevel);
        drawPixelFenceWall(ctx, pen.x, pen.y, pen.x, pen.y + pen.h, enc.fenceLevel);
        drawPixelDecor(ctx, pen, timeSec);

        // Exhibited slimes wandering gently
        const slimes = state.slimes.filter((s) => s.enclosureId === pen.id && !s.escaped);
        slimes.forEach((slime, idx) => {
          const wanderX = Math.sin(timeSec * 0.55 + idx * 2.1) * 0.4;
          const wanderY = Math.cos(timeSec * 0.48 + idx * 1.7) * 0.3;
          const slots = [[1.6, 2.2], [3.3, 2.3], [2.4, 1.4]];
          const [oxSlot, oySlot] = slots[idx % slots.length];
          const pos = isoToPx(pen.x + oxSlot + wanderX, pen.y + oySlot + wanderY);
          drawPixelSlime(ctx, pos.x, pos.y, slime, timeSec, idx * 1.9);
        });

        drawPixelFenceWall(ctx, pen.x, pen.y + pen.h, pen.x + pen.w, pen.y + pen.h, enc.fenceLevel);
        drawPixelFenceWall(ctx, pen.x + pen.w, pen.y, pen.x + pen.w, pen.y + pen.h, enc.fenceLevel);
      } else {
        const c = isoToPx(pen.x + pen.w / 2, pen.y + pen.h / 2);
        const sy = c.y - 6;
        ctx.fillStyle = '#4b3b2c';
        ctx.fillRect(c.x - 27, sy - 8, 54, 15);
        ctx.fillStyle = '#fcf8ef';
        ctx.fillRect(c.x - 26, sy - 7, 52, 13);
        ctx.fillStyle = '#2b2118';
        ctx.font = 'bold 5.5px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(def.name.split(' ')[0], c.x, sy - 1);
        ctx.fillStyle = '#c4681d';
        ctx.fillText(`$${def.unlockCost} ${def.reqRenown}R`, c.x, sy + 5);
      }
    }

    // 4. Central Pixel Slime Fountain
    drawPixelFountain(ctx, timeSec);

    // 5. Terracotta Gift Shop & Cobalt Ticket Booth
    drawPixelBuilding(ctx, 5.1, 11.7, '#d96b38', '#a3481f', 'GIFT');
    drawPixelBuilding(ctx, 8.8, 11.7, '#3c62c7', '#264291', 'TICKETS');

    // 6. Strolling Pixel Visitors (with crisp 1px dark outline like 1993 DinoPark Tycoon)
    const visibleVisitors = Math.min(visitors.length, Math.max(0, econ.visitors));
    for (let i = 0; i < visibleVisitors; i += 1) {
      const v = visitors[i];
      if (!state.paused) {
        v.progress = (v.progress + dt * v.speed) % PATH_LOOP.length;
      }
      const idxA = Math.floor(v.progress);
      const idxB = (idxA + 1) % PATH_LOOP.length;
      const frac = v.progress - idxA;
      const gx = PATH_LOOP[idxA].x + (PATH_LOOP[idxB].x - PATH_LOOP[idxA].x) * frac + v.jitterX;
      const gy = PATH_LOOP[idxA].y + (PATH_LOOP[idxB].y - PATH_LOOP[idxA].y) * frac + v.jitterY;
      const vp = isoToPx(gx, gy);
      const bob = Math.floor(timeSec * 6 + i) % 2;

      ctx.fillStyle = 'rgba(43,33,24,0.35)';
      ctx.fillRect(vp.x - 2, vp.y, 4, 1);
      ctx.fillStyle = '#2b2118';
      ctx.fillRect(vp.x - 2, vp.y - 7 - bob, 4, 7);
      ctx.fillStyle = v.color;
      ctx.fillRect(vp.x - 1, vp.y - 4 - bob, 2, 3);
      ctx.fillStyle = '#ffe0bd';
      ctx.fillRect(vp.x - 1, vp.y - 6 - bob, 2, 2);
    }

    // 7. Escaped Bouncy Slime near Gift Shop
    const escapedSlime = state.slimes.find((s) => s.escaped);
    if (escapedSlime) {
      const ep = isoToPx(5.8 + Math.sin(timeSec * 2) * 0.2, 10.6);
      drawPixelSlime(ctx, ep.x, ep.y, escapedSlime, timeSec, 0.5);
    }

    // 8. Floating Pixel +$ Coin Popups
    for (let i = coinPopups.length - 1; i >= 0; i -= 1) {
      const pop = coinPopups[i];
      pop.age += dt;
      pop.y -= dt * 10;
      if (pop.age > 1.8) {
        coinPopups.splice(i, 1);
        continue;
      }
      ctx.fillStyle = pop.positive ? '#255c3b' : '#8e303c';
      ctx.font = 'bold 7px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(pop.text, Math.round(pop.x), Math.round(pop.y));
    }

    requestAnimationFrame(renderFrame);
  }

  requestAnimationFrame(renderFrame);
}
