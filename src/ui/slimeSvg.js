// 16x16 Pixel-Art Modular Slime SVG Renderer for Oozepark.
// Uses shape-rendering="crispEdges" on an integer pixel grid for razor-sharp retro sprites.

import { SPECIES_BY_ID, RARITY_BY_ID } from '../data/slimes.js';

function px(x, y, w, h, fill, opacity = 1) {
  const op = opacity < 1 ? ` opacity="${opacity}"` : '';
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${op}/>`;
}

function renderPixelCrown(speciesId, p) {
  switch (speciesId) {
    case 'moss':
      return px(5, 2, 2, 1, '#3b8c47') + px(9, 2, 2, 1, '#5bbf65') + px(6, 3, 4, 1, '#3b8c47') + px(7, 3, 2, 1, '#f7d560');
    case 'ember':
      return px(7, 1, 2, 1, '#ffe77a') + px(6, 2, 4, 1, '#ff9e3b') + px(5, 3, 6, 1, '#d9531e');
    case 'pebble':
      return px(4, 2, 2, 2, p.accent) + px(10, 2, 2, 2, p.light) + px(5, 3, 1, 1, p.dark) + px(10, 3, 1, 1, p.dark);
    case 'steamcore':
      return px(5, 1, 2, 1, '#ffffff') + px(8, 0, 3, 2, '#ffffff') + px(6, 2, 4, 1, '#dcebf2');
    case 'terrarium':
      return px(6, 1, 4, 1, '#d6f7ea') + px(5, 2, 2, 1, '#3c9963') + px(9, 2, 2, 1, '#63c485') + px(7, 2, 2, 1, '#ff9eb5');
    case 'magma_glass':
      return px(5, 1, 1, 2, '#ff9e4a') + px(7, 1, 2, 2, '#5b3270') + px(10, 1, 1, 2, '#ff9e4a') + px(6, 3, 4, 1, '#462657');
    case 'lotus_pond':
      return px(4, 2, 2, 1, '#f28eb0') + px(10, 2, 2, 1, '#f28eb0') + px(6, 1, 4, 2, '#ffc2d6') + px(7, 2, 2, 1, '#ffe066');
    case 'dewdrop':
    default:
      return px(7, 1, 2, 1, p.dark) + px(6, 2, 4, 2, p.light) + px(7, 2, 1, 1, '#ffffff');
  }
}

function renderPixelGel(gelId) {
  if (gelId === 'honey') {
    return px(5, 5, 6, 1, '#f7c454') + px(4, 6, 8, 1, '#f7c454') + px(5, 7, 1, 1, '#e6a229') + px(9, 7, 1, 1, '#e6a229');
  }
  if (gelId === 'crystal') {
    return px(5, 5, 2, 1, '#ffffff', 0.85) + px(6, 6, 2, 1, '#ffffff', 0.6) + px(9, 6, 1, 2, '#ffffff', 0.55) + px(4, 8, 1, 2, '#ffffff', 0.45);
  }
  if (gelId === 'cloud') {
    return px(2, 11, 12, 2, '#ffffff', 0.85) + px(3, 10, 2, 1, '#ffffff', 0.75) + px(11, 10, 2, 1, '#ffffff', 0.75);
  }
  // Pudding glossy highlight
  return px(4, 6, 2, 1, '#ffffff', 0.8) + px(4, 7, 1, 1, '#ffffff', 0.65);
}

function renderPixelCore(coreId) {
  switch (coreId) {
    case 'flower':
      return px(7, 10, 2, 2, '#ffe169') + px(6, 10, 1, 1, '#ff9eb5') + px(9, 10, 1, 1, '#ff9eb5') + px(7, 9, 2, 1, '#ff9eb5');
    case 'spark':
      return px(8, 9, 1, 1, '#ffe45e') + px(7, 10, 2, 1, '#ffe45e') + px(7, 11, 1, 1, '#f59e0b');
    case 'fossil':
      return px(6, 10, 4, 2, '#d9871c') + px(7, 10, 2, 1, '#fff3d1');
    case 'crown':
      return px(6, 10, 1, 2, '#ffd24d') + px(7, 11, 2, 1, '#ffd24d') + px(9, 10, 1, 2, '#ffd24d') + px(7, 10, 2, 1, '#b86b0b');
    case 'bubble':
    default:
      return px(6, 10, 2, 2, '#ffffff', 0.55) + px(9, 11, 1, 1, '#ffffff', 0.65);
  }
}

function renderPixelFace(temperamentId) {
  if (temperamentId === 'docile') {
    return (
      px(5, 8, 2, 1, '#2b2118') +
      px(9, 8, 2, 1, '#2b2118') +
      px(4, 9, 1, 1, '#ff8fa3', 0.7) +
      px(11, 9, 1, 1, '#ff8fa3', 0.7) +
      px(7, 9, 2, 1, '#2b2118')
    );
  }
  if (temperamentId === 'showoff') {
    return (
      px(5, 7, 2, 2, '#2b2118') +
      px(9, 7, 2, 2, '#2b2118') +
      px(5, 7, 1, 1, '#ffffff') +
      px(9, 7, 1, 1, '#ffffff') +
      px(6, 9, 4, 1, '#2b2118')
    );
  }
  if (temperamentId === 'shy') {
    return (
      px(5, 8, 1, 1, '#2b2118') +
      px(10, 8, 1, 1, '#2b2118') +
      px(4, 9, 2, 1, '#ff8fa3', 0.8) +
      px(10, 9, 2, 1, '#ff8fa3', 0.8)
    );
  }
  // Bouncy
  return (
    px(5, 7, 2, 2, '#2b2118') +
    px(9, 7, 2, 2, '#2b2118') +
    px(6, 7, 1, 1, '#ffffff') +
    px(10, 7, 1, 1, '#ffffff') +
    px(7, 9, 2, 2, '#d9485b')
  );
}

function renderPixelRarity(rarityRank) {
  if (rarityRank < 2) return '';
  const col = rarityRank >= 4 ? '#f5b83d' : rarityRank === 3 ? '#c074f0' : '#4f78f0';
  return (
    px(1, 3, 1, 1, col) + px(2, 2, 1, 3, col) + px(3, 3, 1, 1, col) +
    px(13, 2, 1, 1, col) + px(14, 1, 1, 3, col) + px(15, 2, 1, 1, col)
  );
}

export function renderSlimeSvg(slime, size = 64) {
  const sp = SPECIES_BY_ID[slime.speciesId] || SPECIES_BY_ID.dewdrop;
  const rar = RARITY_BY_ID[slime.rarityId] || RARITY_BY_ID.common;
  const p = sp.palette;

  // Classic 16x16 pixel slime silhouette (1px dark outline + shaded body)
  const body =
    // Shadow
    px(3, 14, 10, 1, '#3d2e20', 0.28) +
    // Dark 1px outline
    px(5, 4, 6, 1, p.dark) +
    px(3, 5, 2, 1, p.dark) + px(11, 5, 2, 1, p.dark) +
    px(2, 6, 1, 2, p.dark) + px(13, 6, 1, 2, p.dark) +
    px(1, 8, 1, 4, p.dark) + px(14, 8, 1, 4, p.dark) +
    px(2, 12, 2, 1, p.dark) + px(12, 12, 2, 1, p.dark) +
    px(4, 13, 8, 1, p.dark) +
    // Main body fill
    px(5, 5, 6, 1, p.light) +
    px(3, 6, 10, 2, p.main) +
    px(2, 8, 12, 4, p.main) +
    px(4, 12, 8, 1, p.dark, 0.35) +
    px(4, 12, 8, 1, p.main);

  return `
    <svg class="slime-svg pixel-art" viewBox="0 0 16 16" width="${size}" height="${size}" shape-rendering="crispEdges" role="img" aria-label="${sp.name}">
      ${renderPixelRarity(rar.rank)}
      ${body}
      ${renderPixelCore(slime.coreId)}
      ${renderPixelGel(slime.gelId)}
      ${renderPixelCrown(slime.speciesId, p)}
      ${renderPixelFace(slime.temperamentId)}
    </svg>
  `;
}

export function renderMysterySlimeSvg(size = 64) {
  const silhouette =
    px(3, 14, 10, 1, '#3d2e20', 0.22) +
    px(5, 4, 6, 1, '#8c7a66') +
    px(3, 5, 10, 1, '#b8a894') +
    px(2, 6, 12, 6, '#c9bba7') +
    px(4, 12, 8, 1, '#b8a894') +
    // Pixel "?"
    px(6, 6, 4, 1, '#4b3b2c') +
    px(9, 7, 1, 1, '#4b3b2c') +
    px(7, 8, 2, 1, '#4b3b2c') +
    px(7, 9, 1, 1, '#4b3b2c') +
    px(7, 11, 1, 1, '#4b3b2c') +
    // Sparkles
    px(2, 2, 1, 1, '#e59a38') +
    px(13, 3, 1, 1, '#4f78f0');

  return `
    <svg class="slime-svg pixel-art" viewBox="0 0 16 16" width="${size}" height="${size}" shape-rendering="crispEdges" role="img" aria-label="Uncharted Hybrid Silhouette">
      ${silhouette}
    </svg>
  `;
}
