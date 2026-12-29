// Procedural illustrated SVG slime renderer for Oozepark.
// Visually reflects Species, Gel Body, Floating Core Inclusion, Temperament, and Rarity Aura.

import { SPECIES_BY_ID, RARITY_BY_ID } from '../data/slimes.js';

function renderCoreInclusion(coreId) {
  switch (coreId) {
    case 'flower':
      return `
        <g transform="translate(50 66)" opacity="0.88">
          <circle cx="0" cy="-4.5" r="3.2" fill="#ff9eb5"/>
          <circle cx="4.3" cy="-1.2" r="3.2" fill="#ff9eb5"/>
          <circle cx="2.7" cy="3.8" r="3.2" fill="#ff9eb5"/>
          <circle cx="-2.7" cy="3.8" r="3.2" fill="#ff9eb5"/>
          <circle cx="-4.3" cy="-1.2" r="3.2" fill="#ff9eb5"/>
          <circle cx="0" cy="0" r="2.6" fill="#ffe169"/>
        </g>
      `;
    case 'spark':
      return `
        <path d="M51 58 L45 67 L50 67 L48 75 L56 65 L51 65 Z"
              fill="#ffe45e" stroke="#d97706" stroke-width="1" stroke-linejoin="round" opacity="0.92"/>
      `;
    case 'fossil':
      return `
        <g transform="translate(50 67)" opacity="0.86">
          <circle cx="0" cy="0" r="7" fill="#e69a38" stroke="#9a5210" stroke-width="1.2"/>
          <path d="M-2 -1 C-2 -3.5 2 -3.5 2.5 -1 C3 2 -1 4 -3.5 2 C-5.5 0 -3.5 -5 1 -5"
                fill="none" stroke="#fff3d1" stroke-width="1.4" stroke-linecap="round"/>
        </g>
      `;
    case 'crown':
      return `
        <path d="M42 70 L44 61 L48 65 L50 59 L52 65 L56 61 L58 70 Z"
              fill="#ffd24d" stroke="#b86b0b" stroke-width="1.2" stroke-linejoin="round" opacity="0.95"/>
      `;
    case 'bubble':
    default:
      return `
        <g opacity="0.72">
          <circle cx="44" cy="66" r="4.2" fill="#ffffff" fill-opacity="0.5" stroke="#ffffff" stroke-width="1"/>
          <circle cx="54" cy="69" r="3" fill="#ffffff" fill-opacity="0.5" stroke="#ffffff" stroke-width="1"/>
          <circle cx="51" cy="61" r="2" fill="#ffffff" fill-opacity="0.7"/>
        </g>
      `;
  }
}

function renderSpeciesCrown(speciesId, palette) {
  switch (speciesId) {
    case 'moss':
      return `
        <g transform="translate(50 22)">
          <path d="M0 6 Q-2 -2 -10 -5 Q-6 4 0 6 Z" fill="#4aa35a" stroke="#266334" stroke-width="1.2"/>
          <path d="M0 6 Q3 -4 11 -6 Q7 4 0 6 Z" fill="#68c272" stroke="#266334" stroke-width="1.2"/>
          <circle cx="0" cy="4" r="2.2" fill="#f7d560"/>
        </g>
      `;
    case 'ember':
      return `
        <path d="M44 26 Q42 15 50 9 Q53 16 56 13 Q60 20 55 27 Z"
              fill="#ffbe47" stroke="#d9581a" stroke-width="1.3" stroke-linejoin="round"/>
      `;
    case 'pebble':
      return `
        <g>
          <polygon points="35,28 41,17 47,26" fill="${palette.accent}" stroke="${palette.dark}" stroke-width="1.2"/>
          <polygon points="52,25 58,15 65,28" fill="${palette.light}" stroke="${palette.dark}" stroke-width="1.2"/>
        </g>
      `;
    case 'steamcore':
      return `
        <g opacity="0.85">
          <circle cx="43" cy="17" r="5" fill="#ffffff" stroke="#d7e4eb" stroke-width="1"/>
          <circle cx="51" cy="12" r="6.5" fill="#ffffff" stroke="#d7e4eb" stroke-width="1"/>
          <circle cx="59" cy="17" r="4.5" fill="#ffffff" stroke="#d7e4eb" stroke-width="1"/>
        </g>
      `;
    case 'terrarium':
      return `
        <g>
          <path d="M36 28 Q50 10 64 28" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.7"/>
          <path d="M50 28 Q45 19 39 20 Q44 26 50 28 Z" fill="#3c9963"/>
          <path d="M50 28 Q55 18 61 20 Q56 26 50 28 Z" fill="#63c485"/>
          <circle cx="50" cy="19" r="3" fill="#ff9eb5"/>
        </g>
      `;
    case 'magma_glass':
      return `
        <g>
          <polygon points="38,27 44,12 50,24 56,11 62,27" fill="#5b3270" stroke="#ff9e4a" stroke-width="1.4" stroke-linejoin="round"/>
        </g>
      `;
    case 'lotus_pond':
      return `
        <g transform="translate(50 22)">
          <ellipse cx="-8" cy="2" rx="6" ry="3.2" transform="rotate(-20 -8 2)" fill="#f8a5c2" stroke="#c4567c" stroke-width="1"/>
          <ellipse cx="8" cy="2" rx="6" ry="3.2" transform="rotate(20 8 2)" fill="#f8a5c2" stroke="#c4567c" stroke-width="1"/>
          <ellipse cx="0" cy="-2" rx="4.5" ry="6.5" fill="#ffc2d6" stroke="#c4567c" stroke-width="1"/>
          <circle cx="0" cy="1" r="2.4" fill="#ffe066"/>
        </g>
      `;
    case 'dewdrop':
    default:
      return `
        <path d="M50 11 C53 17 56 20 56 23 A6 6 0 1 1 44 23 C44 20 47 17 50 11 Z"
              fill="${palette.light}" stroke="${palette.dark}" stroke-width="1.2" opacity="0.9"/>
      `;
  }
}

function renderGelOverlay(gelId, palette) {
  if (gelId === 'honey') {
    return `
      <path d="M24 44 C30 30 70 30 76 44 C73 50 68 46 65 53 C62 58 57 50 53 54 C48 59 44 48 39 53 C34 57 29 48 24 44 Z"
            fill="#f7c454" fill-opacity="0.58" stroke="#d9871c" stroke-width="1"/>
    `;
  }
  if (gelId === 'crystal') {
    return `
      <g opacity="0.48" stroke="#ffffff" stroke-width="1.3" fill="#ffffff" fill-opacity="0.22">
        <polygon points="34,36 50,27 64,37 52,48"/>
        <polygon points="24,56 34,36 52,48 36,64"/>
        <polygon points="64,37 76,55 62,64 52,48"/>
      </g>
    `;
  }
  if (gelId === 'cloud') {
    return `
      <g fill="#ffffff" fill-opacity="0.72">
        <circle cx="23" cy="70" r="8"/>
        <circle cx="34" cy="74" r="9"/>
        <circle cx="50" cy="76" r="10"/>
        <circle cx="66" cy="74" r="9"/>
        <circle cx="77" cy="70" r="8"/>
      </g>
    `;
  }
  // Pudding glossy highlight
  return `
    <ellipse cx="36" cy="40" rx="9" ry="5" transform="rotate(-24 36 40)" fill="#ffffff" fill-opacity="0.55"/>
    <circle cx="29" cy="48" r="2.6" fill="#ffffff" fill-opacity="0.5"/>
  `;
}

function renderFace(temperamentId) {
  if (temperamentId === 'docile') {
    return `
      <g stroke="#2c241d" stroke-width="2.4" stroke-linecap="round" fill="none">
        <path d="M35 51 Q39 46 43 51"/>
        <path d="M57 51 Q61 46 65 51"/>
        <path d="M46 56 Q50 60 54 56"/>
      </g>
      <circle cx="33" cy="54" r="3" fill="#ff8fa3" opacity="0.45"/>
      <circle cx="67" cy="54" r="3" fill="#ff8fa3" opacity="0.45"/>
    `;
  }
  if (temperamentId === 'showoff') {
    return `
      <g>
        <circle cx="39" cy="50" r="4.2" fill="#2c241d"/>
        <circle cx="61" cy="50" r="4.2" fill="#2c241d"/>
        <circle cx="40.5" cy="48.5" r="1.6" fill="#ffffff"/>
        <circle cx="62.5" cy="48.5" r="1.6" fill="#ffffff"/>
        <path d="M44 55 Q50 62 56 55" stroke="#2c241d" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      </g>
    `;
  }
  if (temperamentId === 'shy') {
    return `
      <g>
        <circle cx="40" cy="51" r="3.4" fill="#2c241d"/>
        <circle cx="60" cy="51" r="3.4" fill="#2c241d"/>
        <circle cx="41" cy="50" r="1.2" fill="#ffffff"/>
        <circle cx="61" cy="50" r="1.2" fill="#ffffff"/>
        <ellipse cx="33" cy="55" rx="4" ry="2.4" fill="#ff8fa3" opacity="0.6"/>
        <ellipse cx="67" cy="55" rx="4" ry="2.4" fill="#ff8fa3" opacity="0.6"/>
        <path d="M47 56 Q50 58 53 56" stroke="#2c241d" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      </g>
    `;
  }
  // Bouncy
  return `
    <g>
      <circle cx="38" cy="49" r="4" fill="#2c241d"/>
      <circle cx="62" cy="49" r="4" fill="#2c241d"/>
      <circle cx="39.4" cy="47.6" r="1.5" fill="#ffffff"/>
      <circle cx="63.4" cy="47.6" r="1.5" fill="#ffffff"/>
      <path d="M45 54 Q50 62 55 54 Z" fill="#e05a6d" stroke="#2c241d" stroke-width="1.6" stroke-linejoin="round"/>
    </g>
  `;
}

function renderRarityAura(rarityRank, uid) {
  if (rarityRank < 2) return '';
  if (rarityRank === 2) {
    return `<circle cx="50" cy="54" r="42" fill="none" stroke="#5b82f2" stroke-width="1.8" stroke-dasharray="5 4" opacity="0.55"/>`;
  }
  if (rarityRank === 3) {
    return `
      <defs>
        <linearGradient id="prism-${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#f792c2"/>
          <stop offset="50%" stop-color="#7ec8f7"/>
          <stop offset="100%" stop-color="#f7d56b"/>
        </linearGradient>
      </defs>
      <circle cx="50" cy="54" r="43" fill="none" stroke="url(#prism-${uid})" stroke-width="2.6" opacity="0.75"/>
    `;
  }
  // Mythic golden aura + stardust
  return `
    <circle cx="50" cy="54" r="44" fill="#f7cf68" fill-opacity="0.18" stroke="#e0892b" stroke-width="2.2" opacity="0.85"/>
    <path d="M16 30 L18 25 L20 30 L25 32 L20 34 L18 39 L16 34 L11 32 Z" fill="#f5b83d"/>
    <path d="M82 24 L83.5 20 L85 24 L89 25.5 L85 27 L83.5 31 L82 27 L78 25.5 Z" fill="#f5b83d"/>
  `;
}

export function renderSlimeSvg(slime, size = 76) {
  const sp = SPECIES_BY_ID[slime.speciesId] || SPECIES_BY_ID.dewdrop;
  const rar = RARITY_BY_ID[slime.rarityId] || RARITY_BY_ID.common;
  const uid = String(slime.id || sp.id).replace(/[^a-zA-Z0-9_-]/g, '');

  return `
    <svg class="slime-svg" viewBox="0 0 100 94" width="${size}" height="${Math.round(size * 0.94)}" role="img" aria-label="${sp.name}">
      <defs>
        <radialGradient id="body-${uid}" cx="38%" cy="32%" r="65%">
          <stop offset="0%" stop-color="${sp.palette.light}"/>
          <stop offset="55%" stop-color="${sp.palette.main}"/>
          <stop offset="100%" stop-color="${sp.palette.dark}"/>
        </radialGradient>
      </defs>
      ${renderRarityAura(rar.rank, uid)}
      <ellipse cx="50" cy="82" rx="30" ry="7" fill="#594636" opacity="0.16"/>
      ${renderSpeciesCrown(slime.speciesId, sp.palette)}
      <path d="M18 65 C18 39 30 24 50 24 C70 24 82 39 82 65 C82 77 70 81 50 81 C30 81 18 77 18 65 Z"
            fill="url(#body-${uid})" stroke="${sp.palette.dark}" stroke-width="2"/>
      ${renderCoreInclusion(slime.coreId)}
      ${renderGelOverlay(slime.gelId, sp.palette)}
      ${renderFace(slime.temperamentId)}
    </svg>
  `;
}

export function renderMysterySlimeSvg(size = 76) {
  return `
    <svg class="slime-svg" viewBox="0 0 100 94" width="${size}" height="${Math.round(size * 0.94)}" role="img" aria-label="Uncharted Hybrid Silhouette">
      <ellipse cx="50" cy="82" rx="28" ry="6.5" fill="#594636" opacity="0.14"/>
      <path d="M19 65 C19 40 31 25 50 25 C69 25 81 40 81 65 C81 77 69 81 50 81 C31 81 19 77 19 65 Z"
            fill="#e6dfd2" stroke="#b5a694" stroke-width="2" stroke-dasharray="5 4"/>
      <text x="50" y="61" text-anchor="middle" font-size="28" font-weight="800" fill="#8c7d6d">?</text>
      <circle cx="24" cy="28" r="3" fill="#f2b84b"/>
      <circle cx="77" cy="25" r="2.5" fill="#6387f2"/>
    </svg>
  `;
}
