// Crisp Pixel-Art Habitat Backdrops (90x28 pixel grid) with visual Fence Lv 1..3 rails.

function px(x, y, w, h, fill, op = 1) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${op < 1 ? ` opacity="${op}"` : ''}/>`;
}

function renderPixelFence(level) {
  let out = '';
  if (level >= 3) {
    out += px(0, 22, 90, 1, '#d99a38') + px(0, 23, 90, 2, '#dff5ff', 0.55) + px(0, 25, 90, 2, '#b3761b');
    for (let x = 4; x < 90; x += 16) out += px(x, 21, 2, 7, '#a86b14');
    return out;
  }
  if (level === 2) {
    out += px(0, 23, 90, 1, '#ffffff') + px(0, 26, 90, 1, '#ebe2d3');
    for (let x = 3; x < 90; x += 10) out += px(x, 21, 2, 7, '#ffffff') + px(x + 2, 21, 1, 7, '#c7bba8');
    return out;
  }
  out += px(0, 24, 90, 1, '#a67546') + px(0, 25, 90, 1, '#7d542d');
  for (let x = 5; x < 90; x += 18) out += px(x, 22, 2, 6, '#8f6136');
  return out;
}

export function renderHabitatBackdrop(habitatId, fenceLevel = 1) {
  let s = '';
  if (habitatId === 'meadow') {
    s =
      px(0, 0, 90, 28, '#dcefd9') +
      px(76, 3, 6, 6, '#fde382') + px(77, 2, 4, 8, '#fde382') +
      px(0, 16, 90, 12, '#a7d99e') +
      px(12, 14, 24, 3, '#a7d99e') + px(54, 15, 28, 3, '#a7d99e') +
      px(0, 20, 90, 8, '#89c77f') +
      // Pixel wildflowers
      px(12, 21, 2, 2, '#ff8fab') + px(22, 22, 2, 1, '#ffe169') +
      px(68, 21, 2, 2, '#ffffff') + px(74, 22, 2, 1, '#ff8fab');
  } else if (habitatId === 'tidepool') {
    s =
      px(0, 0, 90, 28, '#d9f0f7') +
      px(10, 3, 5, 5, '#fff0b3') +
      px(0, 16, 90, 12, '#99d7eb') +
      px(0, 20, 90, 8, '#74c4e0') +
      px(4, 19, 14, 4, '#d4c3aa') + px(72, 18, 15, 5, '#c7b59b') +
      px(26, 21, 8, 1, '#ffffff', 0.75) + px(50, 23, 10, 1, '#ffffff', 0.75);
  } else if (habitatId === 'geothermal') {
    s =
      px(0, 0, 90, 28, '#f7e5d2') +
      px(18, 6, 8, 4, '#ffffff', 0.6) + px(62, 5, 10, 4, '#ffffff', 0.55) +
      px(0, 16, 90, 12, '#d9ae89') +
      px(0, 20, 90, 8, '#84ccd1') +
      px(6, 18, 12, 5, '#99715c') + px(72, 17, 14, 6, '#8c644f');
  } else {
    s =
      px(0, 0, 90, 28, '#e3ddf2') +
      px(8, 12, 5, 16, '#b6a4e6') + px(13, 16, 4, 12, '#82dad4') +
      px(76, 11, 6, 17, '#b6a4e6') + px(71, 16, 5, 12, '#daa8eb') +
      px(0, 20, 90, 8, '#c8bede') +
      px(43, 4, 4, 4, '#fde382', 0.8);
  }

  return `
    <svg class="habitat-bg-svg pixel-art" viewBox="0 0 90 28" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true">
      ${s}
      ${renderPixelFence(fenceLevel)}
    </svg>
  `;
}
