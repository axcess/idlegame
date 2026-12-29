// Live Isometric Park Overview Canvas for Oozepark.
// Inspired by MECC's DinoPark Tycoon (1993) and Zoo Tycoon: Dinosaur Digs.
// Pure UI visualizer: reads state, renders 60fps isometric pens, fences, slimes,
// fountain, ticket booth, and strolling visitors; dispatches click callbacks.

import { SPECIES_BY_ID, RARITY_BY_ID } from '../data/slimes.js';
import { HABITAT_BY_ID } from '../data/habitats.js';
import { evaluateParkEconomy } from '../sim/park.js';

// Isometric projection helpers (2:1 classic tycoon diamond ratio)
const TILE_W = 48;
const TILE_H = 24;

function isoToScreen(gx, gy, originX, originY) {
  return {
    x: originX + (gx - gy) * (TILE_W / 2),
    y: originY + (gx + gy) * (TILE_H / 2),
  };
}

function screenToIso(sx, sy, originX, originY) {
  const dx = sx - originX;
  const dy = sy - originY;
  const gx = (dx / (TILE_W / 2) + dy / (TILE_H / 2)) / 2;
  const gy = (dy / (TILE_H / 2) - dx / (TILE_W / 2)) / 2;
  return { gx, gy };
}

// 4 Isometric Enclosures arranged around a central plaza (14x14 park grid)
const PEN_LAYOUT = [
  { id: 'meadow', x: 1, y: 1, w: 5, h: 4 },
  { id: 'tidepool', x: 8, y: 1, w: 5, h: 4 },
  { id: 'geothermal', x: 1, y: 7, w: 5, h: 4 },
  { id: 'cavern', x: 8, y: 7, w: 5, h: 4 },
];

// Visitor walking loop waypoints around the central plaza & walkways
const PATH_LOOP = [
  { x: 6.5, y: 12.2 },
  { x: 6.5, y: 6.2 },
  { x: 1.8, y: 5.8 },
  { x: 6.5, y: 5.8 },
  { x: 6.5, y: 1.6 },
  { x: 7.5, y: 5.8 },
  { x: 12.2, y: 5.8 },
  { x: 7.5, y: 6.2 },
  { x: 7.5, y: 11.4 },
];

const VISITOR_COLORS = ['#e86452', '#3c78d8', '#f2b84b', '#8e63ce', '#3fa370', '#e882b4', '#4ca6b8'];

function drawDiamond(ctx, gx, gy, gw, gh, ox, oy, fill, stroke = null, lineWidth = 1) {
  const p0 = isoToScreen(gx, gy, ox, oy);
  const p1 = isoToScreen(gx + gw, gy, ox, oy);
  const p2 = isoToScreen(gx + gw, gy + gh, ox, oy);
  const p3 = isoToScreen(gx, gy + gh, ox, oy);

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
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawFenceWall(ctx, x1, y1, x2, y2, ox, oy, fenceLevel) {
  const p1 = isoToScreen(x1, y1, ox, oy);
  const p2 = isoToScreen(x2, y2, ox, oy);
  const h = fenceLevel >= 3 ? 17 : fenceLevel === 2 ? 14 : 10;

  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.lineTo(p2.x, p2.y - h);
  ctx.lineTo(p1.x, p1.y - h);
  ctx.closePath();

  if (fenceLevel >= 3) {
    ctx.fillStyle = 'rgba(220, 245, 255, 0.45)';
    ctx.fill();
    ctx.strokeStyle = '#c98a2c';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (fenceLevel === 2) {
    ctx.fillStyle = 'rgba(255, 252, 245, 0.72)';
    ctx.fill();
    ctx.strokeStyle = '#b9ad99';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(184, 138, 90, 0.58)';
    ctx.fill();
    ctx.strokeStyle = '#8f6237';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // Fence posts along the edge
  const steps = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1)));
  ctx.strokeStyle = fenceLevel >= 3 ? '#b3761b' : fenceLevel === 2 ? '#9e9280' : '#7a512a';
  ctx.lineWidth = 2;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const px = p1.x + (p2.x - p1.x) * t;
    const py = p1.y + (p2.y - p1.y) * t;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, py - h - 1);
    ctx.stroke();
  }
}

function drawHabitatDecor(ctx, pen, ox, oy, timeSec) {
  const cx = pen.x + pen.w / 2;
  const cy = pen.y + pen.h / 2;

  if (pen.id === 'meadow') {
    // Little pond + wildflowers + cozy shade tree
    const pond = isoToScreen(pen.x + 1.4, pen.y + 1.4, ox, oy);
    ctx.fillStyle = '#8dd6ec';
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y, 18, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Tree in back corner
    const tree = isoToScreen(pen.x + 4.1, pen.y + 0.9, ox, oy);
    ctx.fillStyle = '#8c6239';
    ctx.fillRect(tree.x - 2.5, tree.y - 14, 5, 14);
    ctx.fillStyle = '#4e9e5c';
    ctx.beginPath();
    ctx.arc(tree.x, tree.y - 18, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#73c47d';
    ctx.beginPath();
    ctx.arc(tree.x - 3, tree.y - 21, 7, 0, Math.PI * 2);
    ctx.fill();

    // Wildflower dots
    const dots = [
      [pen.x + 0.9, pen.y + 3.1, '#ff8fab'],
      [pen.x + 3.6, pen.y + 3.2, '#ffd859'],
      [pen.x + 2.7, pen.y + 0.9, '#ffffff'],
    ];
    for (const [fx, fy, col] of dots) {
      const p = isoToScreen(fx, fy, ox, oy);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pen.id === 'tidepool') {
    // Shimmering turquoise tidepool + river stones
    const pool = isoToScreen(cx, cy, ox, oy);
    ctx.fillStyle = '#6ecae3';
    ctx.beginPath();
    ctx.ellipse(pool.x, pool.y, 38, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    const ripple = 1 + Math.sin(timeSec * 2.2) * 0.06;
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(pool.x, pool.y, 24 * ripple, 10 * ripple, 0, 0, Math.PI * 2);
    ctx.stroke();

    const rock = isoToScreen(pen.x + 1.1, pen.y + 1.2, ox, oy);
    ctx.fillStyle = '#c4b8a6';
    ctx.beginPath();
    ctx.ellipse(rock.x, rock.y, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (pen.id === 'geothermal') {
    // Steaming hot spring + basalt rocks + rising steam puffs
    const pool = isoToScreen(cx, cy, ox, oy);
    ctx.fillStyle = '#7cd2d6';
    ctx.beginPath();
    ctx.ellipse(pool.x, pool.y, 32, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Basalt mound
    const mound = isoToScreen(pen.x + 1.2, pen.y + 1.2, ox, oy);
    ctx.fillStyle = '#8c6957';
    ctx.beginPath();
    ctx.moveTo(mound.x - 14, mound.y + 2);
    ctx.lineTo(mound.x, mound.y - 16);
    ctx.lineTo(mound.x + 14, mound.y + 2);
    ctx.closePath();
    ctx.fill();

    // Animated steam puffs
    for (let i = 0; i < 3; i += 1) {
      const phase = (timeSec * 0.7 + i * 0.33) % 1;
      const sx = pool.x - 10 + i * 11 + Math.sin(timeSec * 2 + i) * 3;
      const sy = pool.y - 6 - phase * 22;
      ctx.fillStyle = `rgba(255, 255, 255, ${(1 - phase) * 0.55})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 4 + phase * 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Crystal Cavern: glowing amethyst & teal quartz clusters
    const clusters = [
      [pen.x + 1.2, pen.y + 1.1, '#a993e8', 16],
      [pen.x + 4.0, pen.y + 1.2, '#79d9d2', 14],
      [pen.x + 1.1, pen.y + 3.2, '#d39be8', 11],
    ];
    for (const [qx, qy, col, qh] of clusters) {
      const p = isoToScreen(qx, qy, ox, oy);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(p.x - 6, p.y);
      ctx.lineTo(p.x, p.y - qh);
      ctx.lineTo(p.x + 6, p.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
}

function drawCentralFountain(ctx, ox, oy, timeSec) {
  const c = isoToScreen(7, 6, ox, oy);
  // Circular stone basin
  ctx.fillStyle = '#d9d2c5';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y + 2, 26, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6ecae8';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, 21, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Golden Slime Statue in center
  ctx.fillStyle = '#e5a93b';
  ctx.beginPath();
  ctx.arc(c.x, c.y - 6, 9, Math.PI, 0);
  ctx.lineTo(c.x + 9, c.y + 1);
  ctx.lineTo(c.x - 9, c.y + 1);
  ctx.closePath();
  ctx.fill();

  // Animated water arcs
  const pulse = (timeSec * 3) % 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(c.x, c.y - 11, 5 + pulse * 8, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
}

function drawBuilding(ctx, gx, gy, ox, oy, roofColor, wallColor, label) {
  const p = isoToScreen(gx, gy, ox, oy);
  // Isometric cozy pavilion / booth
  ctx.fillStyle = wallColor;
  ctx.beginPath();
  ctx.moveTo(p.x - 18, p.y - 2);
  ctx.lineTo(p.x, p.y + 7);
  ctx.lineTo(p.x + 18, p.y - 2);
  ctx.lineTo(p.x + 18, p.y - 16);
  ctx.lineTo(p.x, p.y - 7);
  ctx.lineTo(p.x - 18, p.y - 16);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(44,36,29,0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Pitched roof (DinoPark Tycoon terracotta / cobalt style!)
  ctx.fillStyle = roofColor;
  ctx.beginPath();
  ctx.moveTo(p.x - 21, p.y - 15);
  ctx.lineTo(p.x, p.y - 28);
  ctx.lineTo(p.x + 21, p.y - 15);
  ctx.lineTo(p.x, p.y - 5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(44,36,29,0.25)';
  ctx.stroke();

  if (label) {
    ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#2c241d';
    ctx.fillText(label, p.x, p.y + 18);
  }
}

function drawIsoSlime(ctx, sx, sy, slime, timeSec, phaseOffset) {
  const sp = SPECIES_BY_ID[slime.speciesId] || SPECIES_BY_ID.dewdrop;
  const rar = RARITY_BY_ID[slime.rarityId] || RARITY_BY_ID.common;
  const hop = Math.abs(Math.sin(timeSec * 2.6 + phaseOffset)) * 5.5;
  const squish = 1 + Math.sin(timeSec * 5.2 + phaseOffset) * 0.04;

  // Ground shadow
  ctx.fillStyle = 'rgba(44, 36, 29, 0.22)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 2, 11 - hop * 0.3, 5 - hop * 0.15, 0, 0, Math.PI * 2);
  ctx.fill();

  const by = sy - hop;

  // Rarity halo
  if (rar.rank >= 2) {
    ctx.strokeStyle = rar.rank >= 4 ? '#f5b83d' : rar.rank === 3 ? '#b56fe8' : '#4f78f0';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(sx, by - 8, 15, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Slime dome body
  ctx.fillStyle = sp.palette.main;
  ctx.strokeStyle = sp.palette.dark;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(sx - 12 * squish, by);
  ctx.bezierCurveTo(sx - 12 * squish, by - 14 / squish, sx - 6, by - 18 / squish, sx, by - 18 / squish);
  ctx.bezierCurveTo(sx + 6, by - 18 / squish, sx + 12 * squish, by - 14 / squish, sx + 12 * squish, by);
  ctx.quadraticCurveTo(sx, by + 3, sx - 12 * squish, by);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gel highlight or Honey glaze
  if (slime.gelId === 'honey') {
    ctx.fillStyle = 'rgba(247, 196, 84, 0.7)';
    ctx.beginPath();
    ctx.ellipse(sx, by - 12, 8, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
    ctx.beginPath();
    ctx.ellipse(sx - 4, by - 12, 3.5, 2, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Species crown accents (lotus / leaves / flame)
  if (slime.speciesId === 'lotus_pond') {
    ctx.fillStyle = '#f8a5c2';
    ctx.beginPath();
    ctx.arc(sx, by - 19, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (slime.speciesId === 'moss' || slime.speciesId === 'terrarium') {
    ctx.fillStyle = '#4aa35a';
    ctx.beginPath();
    ctx.ellipse(sx - 3, by - 19, 4, 2, -0.4, 0, Math.PI * 2);
    ctx.ellipse(sx + 3, by - 19, 4, 2, 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (slime.speciesId === 'ember' || slime.speciesId === 'magma_glass') {
    ctx.fillStyle = '#ffbe47';
    ctx.beginPath();
    ctx.moveTo(sx - 4, by - 16);
    ctx.lineTo(sx, by - 24);
    ctx.lineTo(sx + 4, by - 16);
    ctx.closePath();
    ctx.fill();
  }

  // Cute eyes
  ctx.fillStyle = '#2c241d';
  ctx.beginPath();
  ctx.arc(sx - 3.8, by - 8, 1.5, 0, Math.PI * 2);
  ctx.arc(sx + 3.8, by - 8, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Escaped indicator pill
  if (slime.escaped) {
    ctx.fillStyle = '#d9534f';
    ctx.beginPath();
    ctx.roundRect(sx - 24, by - 36, 48, 14, 7);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 8.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('! Recall', sx, by - 26);
  }
}

export function createParkCanvasController(canvas, getState, callbacks) {
  const ctx = canvas.getContext('2d');
  let hoveredPenId = null;
  let lastParkHour = -1;
  const coinPopups = [];

  // Persistent strolling visitor sprites
  const visitors = Array.from({ length: 24 }, (_, idx) => ({
    progress: (idx * 0.37) % PATH_LOOP.length,
    speed: 0.42 + (idx % 5) * 0.07,
    color: VISITOR_COLORS[idx % VISITOR_COLORS.length],
    jitterX: ((idx * 13) % 7 - 3) * 0.08,
    jitterY: ((idx * 17) % 7 - 3) * 0.08,
  }));

  function getLayoutMetrics() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width));
    const h = Math.max(280, Math.round(rect.height));
    const originX = w / 2;
    const originY = 42;
    return { w, h, originX, originY };
  }

  function hitTestPen(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const { originX, originY } = getLayoutMetrics();
    const { gx, gy } = screenToIso(sx, sy, originX, originY);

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
    // First check if user clicked an escaped slime near the Gift Shop
    const escaped = state.slimes.find((s) => s.escaped);
    if (escaped) {
      const rect = canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const { originX, originY } = getLayoutMetrics();
      const ep = isoToScreen(5.8, 10.6, originX, originY);
      if (Math.hypot(sx - ep.x, sy - ep.y) < 34) {
        callbacks.onRecallSlime?.(escaped.id);
        return;
      }
    }

    const penId = hitTestPen(e.clientX, e.clientY);
    if (penId) {
      callbacks.onSelectEnclosure?.(penId);
    }
  });

  let lastFrameMs = performance.now();

  function renderFrame(nowMs) {
    const dt = Math.min(0.1, (nowMs - lastFrameMs) / 1000);
    lastFrameMs = nowMs;
    const timeSec = nowMs / 1000;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const { w, h, originX, originY } = getLayoutMetrics();
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const state = getState();
    const econ = evaluateParkEconomy(state);

    // Spawn floating +$ coin popup when Park Hour advances
    if (lastParkHour >= 0 && state.stats.parkHours > lastParkHour && econ.netProfit !== 0) {
      const booth = isoToScreen(7.3, 12.2, originX, originY);
      coinPopups.push({
        x: booth.x,
        y: booth.y - 24,
        text: `${econ.netProfit >= 0 ? '+' : ''}$${econ.netProfit}`,
        positive: econ.netProfit >= 0,
        age: 0,
      });
    }
    lastParkHour = state.stats.parkHours;

    // 1. Base Isometric Sanctuary Park Lawn (14x13)
    drawDiamond(ctx, 0, 0, 14, 13, originX, originY, '#b9dfa8', '#9bc789', 1.5);

    // 2. Paved Visitor Walkways & Central Plaza (DinoPark warm stone paths)
    drawDiamond(ctx, 6, 0.5, 2, 12.2, originX, originY, '#efe5d3', '#dfd1ba', 1);
    drawDiamond(ctx, 0.5, 5, 13, 2, originX, originY, '#efe5d3', '#dfd1ba', 1);
    drawDiamond(ctx, 5.4, 4.6, 3.2, 2.8, originX, originY, '#f7f0e2', '#dfd1ba', 1.2);

    // 3. Draw the 4 Isometric Enclosures
    for (const pen of PEN_LAYOUT) {
      const enc = state.enclosures[pen.id];
      const def = HABITAT_BY_ID[pen.id];
      const isHovered = hoveredPenId === pen.id;

      // Ground tile color by biome
      const groundFill = !enc.unlocked
        ? '#d8d2c3'
        : pen.id === 'meadow'
          ? '#9ed48e'
          : pen.id === 'tidepool'
            ? '#bce6ef'
            : pen.id === 'geothermal'
              ? '#e8c4a2'
              : '#d5cceb';

      drawDiamond(
        ctx,
        pen.x,
        pen.y,
        pen.w,
        pen.h,
        originX,
        originY,
        groundFill,
        isHovered ? '#d97736' : 'rgba(60, 50, 40, 0.22)',
        isHovered ? 2.5 : 1,
      );

      // Back fences (top-left & top-right edges)
      if (enc.unlocked) {
        drawFenceWall(ctx, pen.x, pen.y, pen.x + pen.w, pen.y, originX, originY, enc.fenceLevel);
        drawFenceWall(ctx, pen.x, pen.y, pen.x, pen.y + pen.h, originX, originY, enc.fenceLevel);
        drawHabitatDecor(ctx, pen, originX, originY, timeSec);

        // Draw exhibited slimes inside this pen
        const slimes = state.slimes.filter((s) => s.enclosureId === pen.id && !s.escaped);
        slimes.forEach((slime, idx) => {
          const wanderX = Math.sin(timeSec * 0.55 + idx * 2.1) * 0.45;
          const wanderY = Math.cos(timeSec * 0.48 + idx * 1.7) * 0.35;
          const slotOffsets = [
            [1.6, 2.2],
            [3.2, 2.4],
            [2.4, 1.4],
          ];
          const [oxSlot, oySlot] = slotOffsets[idx % slotOffsets.length];
          const pos = isoToScreen(pen.x + oxSlot + wanderX, pen.y + oySlot + wanderY, originX, originY);
          drawIsoSlime(ctx, pos.x, pos.y, slime, timeSec, idx * 1.9);
        });

        // Front fences (bottom-left & bottom-right edges)
        drawFenceWall(ctx, pen.x, pen.y + pen.h, pen.x + pen.w, pen.y + pen.h, originX, originY, enc.fenceLevel);
        drawFenceWall(ctx, pen.x + pen.w, pen.y, pen.x + pen.w, pen.y + pen.h, originX, originY, enc.fenceLevel);
      } else {
        // Locked plot sign
        const center = isoToScreen(pen.x + pen.w / 2, pen.y + pen.h / 2, originX, originY);
        ctx.fillStyle = 'rgba(255, 252, 245, 0.9)';
        ctx.strokeStyle = '#c4b8a5';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(center.x - 56, center.y - 16, 112, 30, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#62564b';
        ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(def.name, center.x, center.y - 3);
        ctx.fillStyle = '#d97736';
        ctx.font = '700 9.5px "JetBrains Mono", monospace';
        ctx.fillText(`$${def.unlockCost} · ${def.reqRenown} Renown`, center.x, center.y + 9);
      }

      // Crisp floating enclosure nameplate
      if (enc.unlocked) {
        const badgePos = isoToScreen(pen.x + pen.w / 2, pen.y + pen.h + 0.15, originX, originY);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.beginPath();
        ctx.roundRect(badgePos.x - 46, badgePos.y - 2, 92, 16, 8);
        ctx.fill();
        ctx.fillStyle = '#2c241d';
        ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(def.name, badgePos.x, badgePos.y + 9);
      }
    }

    // 4. Central Slime Fountain
    drawCentralFountain(ctx, originX, originY, timeSec);

    // 5. Entrance Ticket Booth & Gift Shop (DinoPark Tycoon charm!)
    drawBuilding(ctx, 5.2, 11.8, originX, originY, '#d96b38', '#fbf5ea', 'Gift Shop');
    drawBuilding(ctx, 8.7, 11.8, originX, originY, '#3c5ce5', '#fbf5ea', 'Tickets');

    // 6. Strolling Animated Visitors (scaled to current park turnout)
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
      const vp = isoToScreen(gx, gy, originX, originY);
      const stepBob = Math.abs(Math.sin(timeSec * 8 + i)) * 2;

      // Tiny isometric visitor sprite
      ctx.fillStyle = 'rgba(44,36,29,0.22)';
      ctx.beginPath();
      ctx.ellipse(vp.x, vp.y + 1, 3.5, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = v.color;
      ctx.beginPath();
      ctx.roundRect(vp.x - 2.6, vp.y - 8 - stepBob, 5.2, 7.5, 2);
      ctx.fill();

      ctx.fillStyle = '#f7d5b5';
      ctx.beginPath();
      ctx.arc(vp.x, vp.y - 10.5 - stepBob, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. Escaped Bouncy Slime wandering near Gift Shop!
    const escapedSlime = state.slimes.find((s) => s.escaped);
    if (escapedSlime) {
      const ep = isoToScreen(5.8 + Math.sin(timeSec * 2) * 0.2, 10.6, originX, originY);
      drawIsoSlime(ctx, ep.x, ep.y, escapedSlime, timeSec, 0.5);
    }

    // 8. Floating +$ Coin Popups
    for (let i = coinPopups.length - 1; i >= 0; i -= 1) {
      const pop = coinPopups[i];
      pop.age += dt;
      pop.y -= dt * 22;
      if (pop.age > 1.8) {
        coinPopups.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = Math.max(0, 1 - pop.age / 1.8);
      ctx.font = '800 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = pop.positive ? '#2b7a53' : '#b84a5a';
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
    requestAnimationFrame(renderFrame);
  }

  requestAnimationFrame(renderFrame);
}
