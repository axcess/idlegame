// Storybook illustrated SVG habitat backdrops with visual Fence Level upgrades (Lv 1..3).

function renderFence(level) {
  if (level >= 3) {
    // Lv 3: Conservatory brass & glass rail
    return `
      <g opacity="0.92">
        <rect x="0" y="92" width="360" height="4" fill="#d99a38"/>
        <rect x="0" y="102" width="360" height="5" fill="#b37820"/>
        <rect x="0" y="96" width="360" height="6" fill="#ffffff" fill-opacity="0.35"/>
        <rect x="24" y="88" width="6" height="22" rx="2" fill="#c78828"/>
        <rect x="116" y="88" width="6" height="22" rx="2" fill="#c78828"/>
        <rect x="238" y="88" width="6" height="22" rx="2" fill="#c78828"/>
        <rect x="330" y="88" width="6" height="22" rx="2" fill="#c78828"/>
      </g>
    `;
  }
  if (level === 2) {
    // Lv 2: Crisp cream conservatory picket fence
    return `
      <g opacity="0.9">
        <rect x="0" y="95" width="360" height="4" fill="#f7f2e8" stroke="#c7bba8" stroke-width="0.8"/>
        <rect x="0" y="104" width="360" height="4" fill="#f7f2e8" stroke="#c7bba8" stroke-width="0.8"/>
        <rect x="18" y="89" width="8" height="21" rx="2" fill="#ffffff" stroke="#c7bba8" stroke-width="0.8"/>
        <rect x="78" y="89" width="8" height="21" rx="2" fill="#ffffff" stroke="#c7bba8" stroke-width="0.8"/>
        <rect x="148" y="89" width="8" height="21" rx="2" fill="#ffffff" stroke="#c7bba8" stroke-width="0.8"/>
        <rect x="218" y="89" width="8" height="21" rx="2" fill="#ffffff" stroke="#c7bba8" stroke-width="0.8"/>
        <rect x="288" y="89" width="8" height="21" rx="2" fill="#ffffff" stroke="#c7bba8" stroke-width="0.8"/>
        <rect x="338" y="89" width="8" height="21" rx="2" fill="#ffffff" stroke="#c7bba8" stroke-width="0.8"/>
      </g>
    `;
  }
  // Lv 1: Low rustic wooden rail
  return `
    <g opacity="0.82">
      <rect x="0" y="98" width="360" height="4" fill="#b88b5a"/>
      <rect x="26" y="93" width="7" height="17" rx="1.5" fill="#9c7143"/>
      <rect x="128" y="93" width="7" height="17" rx="1.5" fill="#9c7143"/>
      <rect x="232" y="93" width="7" height="17" rx="1.5" fill="#9c7143"/>
      <rect x="328" y="93" width="7" height="17" rx="1.5" fill="#9c7143"/>
    </g>
  `;
}

export function renderHabitatBackdrop(habitatId, fenceLevel = 1) {
  let scene = '';
  if (habitatId === 'meadow') {
    scene = `
      <rect width="360" height="110" fill="#eaf6ec"/>
      <circle cx="312" cy="26" r="18" fill="#fde392" opacity="0.85"/>
      <path d="M0 78 Q90 48 190 72 T360 64 L360 110 L0 110 Z" fill="#c7e8c9"/>
      <path d="M0 92 Q120 68 240 88 T360 80 L360 110 L0 110 Z" fill="#a8dba9"/>
      <circle cx="52" cy="84" r="3" fill="#ff9eb5"/>
      <circle cx="62" cy="88" r="2.5" fill="#ffe169"/>
      <circle cx="294" cy="82" r="3" fill="#ffffff"/>
      <circle cx="304" cy="86" r="2.5" fill="#ff9eb5"/>
    `;
  } else if (habitatId === 'tidepool') {
    scene = `
      <rect width="360" height="110" fill="#e5f5fa"/>
      <circle cx="56" cy="24" r="15" fill="#fff3c4" opacity="0.85"/>
      <path d="M0 70 Q100 58 200 72 T360 66 L360 110 L0 110 Z" fill="#b7e5f2"/>
      <path d="M0 88 Q90 78 180 90 T360 84 L360 110 L0 110 Z" fill="#8fd3e8"/>
      <ellipse cx="48" cy="88" rx="22" ry="8" fill="#d9cbb8"/>
      <ellipse cx="318" cy="86" rx="26" ry="9" fill="#cfc0ab"/>
      <path d="M120 84 Q140 80 160 84" stroke="#ffffff" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.7"/>
      <path d="M210 92 Q232 88 254 92" stroke="#ffffff" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.7"/>
    `;
  } else if (habitatId === 'geothermal') {
    scene = `
      <rect width="360" height="110" fill="#fdf1e4"/>
      <circle cx="95" cy="34" r="22" fill="#ffffff" opacity="0.55"/>
      <circle cx="116" cy="28" r="16" fill="#ffffff" opacity="0.5"/>
      <circle cx="268" cy="32" r="20" fill="#ffffff" opacity="0.5"/>
      <path d="M0 72 Q95 52 195 72 T360 62 L360 110 L0 110 Z" fill="#e6be9e"/>
      <path d="M0 88 Q120 76 240 88 T360 82 L360 110 L0 110 Z" fill="#9cd9df"/>
      <ellipse cx="44" cy="88" rx="24" ry="9" fill="#a88068"/>
      <ellipse cx="322" cy="86" rx="26" ry="10" fill="#9c735c"/>
    `;
  } else {
    // Crystal Cavern (cozy sunlit amethyst alcove)
    scene = `
      <rect width="360" height="110" fill="#eeeaf7"/>
      <polygon points="28,110 44,44 62,110" fill="#c9bef0"/>
      <polygon points="48,110 62,62 76,110" fill="#a6e3e0" opacity="0.85"/>
      <polygon points="296,110 314,40 332,110" fill="#c9bef0"/>
      <polygon points="280,110 294,64 308,110" fill="#e5c0f0" opacity="0.85"/>
      <path d="M0 86 Q120 74 240 86 T360 80 L360 110 L0 110 Z" fill="#d7d0eb"/>
      <circle cx="180" cy="22" r="10" fill="#fde392" opacity="0.7"/>
    `;
  }

  return `
    <svg class="habitat-bg-svg" viewBox="0 0 360 110" preserveAspectRatio="none" aria-hidden="true">
      ${scene}
      ${renderFence(fenceLevel)}
    </svg>
  `;
}
