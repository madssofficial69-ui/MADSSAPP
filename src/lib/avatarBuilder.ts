// Tactical Full-Body / Half-Body Cyber-Character Creator.
// Exports safe data:image/svg+xml URLs for instant live preview AND rasterizes
// cleanly via <canvas> into compressed JPEG data URLs (< 150 KB) for Firestore photoUrl.

import { MAX_AVATAR_DATA_URL_LENGTH } from './types';

export type AvatarSkinId = 'porcelain' | 'peach' | 'honey' | 'tan' | 'caramel' | 'cocoa' | 'espresso' | 'cyber';
export type AvatarHairStyle =
  | 'spiky'
  | 'swoop'
  | 'buzz'
  | 'short'
  | 'wavy'
  | 'curly'
  | 'ponytail'
  | 'mohawk';
export type AvatarEyeStyle = 'glow-cyan' | 'crimson-rage' | 'golden-apex' | 'visor-slit' | 'focused' | 'classic' | 'happy' | 'chill' | 'sparkle';
export type AvatarMouthStyle = 'smirk' | 'cool' | 'grin' | 'smile' | 'fangs' | 'cat' | 'surprised';
export type AvatarAccessory =
  | 'none'
  | 'oni-mask'
  | 'cyber-visor'
  | 'hood'
  | 'plasma-crown'
  | 'sunglasses'
  | 'headphones'
  | 'halo'
  | 'glasses'
  | 'crown'
  | 'cap';
export type AvatarOutfit = 'exosuit' | 'shinobi' | 'cyberjacket' | 'mechknight' | 'hoodie' | 'tee' | 'blazer' | 'varsity';
export type CharacterBackGear = 'none' | 'dual-katana' | 'mech-wings' | 'energy-cape' | 'plasma-pack';
export type CharacterAura = 'none' | 'lightning' | 'inferno' | 'void' | 'cyber-grid';

export interface AvatarConfig {
  skin: string;
  bgFrom: string;
  bgTo: string;
  hairStyle: AvatarHairStyle;
  hairColor: string;
  eyeStyle: AvatarEyeStyle;
  mouthStyle: AvatarMouthStyle;
  accessory: AvatarAccessory;
  outfit: AvatarOutfit;
  outfitColor: string;
  backGear?: CharacterBackGear;
  aura?: CharacterAura;
  scar?: boolean;
  blush?: boolean;
}

export const AVATAR_SKIN_TONES = [
  { id: 'porcelain', hex: '#fde4d2', shade: '#efc3a8', label: 'Porcelain' },
  { id: 'peach', hex: '#f7c9a6', shade: '#e2a67c', label: 'Peach' },
  { id: 'honey', hex: '#e8b080', shade: '#cf8e5a', label: 'Honey' },
  { id: 'tan', hex: '#cf9262', shade: '#b07244', label: 'Tan' },
  { id: 'caramel', hex: '#b07043', shade: '#8d532d', label: 'Caramel' },
  { id: 'cocoa', hex: '#86502d', shade: '#66381c', label: 'Cocoa' },
  { id: 'espresso', hex: '#59331d', shade: '#3f2111', label: 'Obsidian' },
  { id: 'cyber', hex: '#94a3b8', shade: '#475569', label: 'Chrome Synth' },
];

export const AVATAR_HAIR_COLORS = [
  { hex: '#09090b', label: 'Obsidian' },
  { hex: '#e11d48', label: 'Crimson' },
  { hex: '#06b6d4', label: 'Cyber Cyan' },
  { hex: '#9333ea', label: 'Void Violet' },
  { hex: '#eab308', label: 'Solar Gold' },
  { hex: '#10b981', label: 'Venom' },
  { hex: '#f8fafc', label: 'Frost White' },
  { hex: '#3b2416', label: 'Espresso' },
  { hex: '#4f46e5', label: 'Indigo' },
  { hex: '#f97316', label: 'Blaze' },
];

export const AVATAR_BG_PRESETS = [
  { from: '#060913', to: '#0891b2', label: 'Obsidian Cyan' },
  { from: '#09090b', to: '#be123c', label: 'CrimsonVoid' },
  { from: '#020617', to: '#7c3aed', label: 'Phantom Violet' },
  { from: '#042f2e', to: '#10b981', label: 'Bio Matrix' },
  { from: '#1c1917', to: '#ea580c', label: 'Inferno Forge' },
  { from: '#0f172a', to: '#eab308', label: 'Apex Gold' },
  { from: '#0f172a', to: '#334155', label: 'Stealth Dark' },
  { from: '#1e1b4b', to: '#ec4899', label: 'Cyber Synth' },
];

export const AVATAR_OUTFIT_COLORS = [
  '#0f172a',
  '#dc2626',
  '#0891b2',
  '#7c3aed',
  '#059669',
  '#d97706',
  '#db2777',
  '#334155',
  '#f8fafc',
];

export const DEFAULT_AVATAR_CONFIG: AvatarConfig = {
  skin: '#f7c9a6',
  bgFrom: '#060913',
  bgTo: '#0891b2',
  hairStyle: 'spiky',
  hairColor: '#09090b',
  eyeStyle: 'glow-cyan',
  mouthStyle: 'smirk',
  accessory: 'cyber-visor',
  outfit: 'exosuit',
  outfitColor: '#0f172a',
  backGear: 'dual-katana',
  aura: 'lightning',
  scar: true,
  blush: false,
};

function escHex(val: string, fallback: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(val) ? val : fallback;
}

function getShadeForSkin(hex: string): string {
  return AVATAR_SKIN_TONES.find((t) => t.hex.toLowerCase() === hex.toLowerCase())?.shade ?? '#d69e74';
}

export function randomAvatarConfig(): AvatarConfig {
  const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
  const bg = pick(AVATAR_BG_PRESETS);
  const skin = pick(AVATAR_SKIN_TONES);
  const hairStyles: AvatarHairStyle[] = ['spiky', 'swoop', 'buzz', 'short', 'wavy', 'curly', 'ponytail', 'mohawk'];
  const eyeStyles: AvatarEyeStyle[] = ['glow-cyan', 'crimson-rage', 'golden-apex', 'visor-slit', 'focused'];
  const mouthStyles: AvatarMouthStyle[] = ['smirk', 'cool', 'fangs', 'grin'];
  const accessories: AvatarAccessory[] = ['none', 'oni-mask', 'cyber-visor', 'hood', 'plasma-crown', 'sunglasses', 'headphones'];
  const outfits: AvatarOutfit[] = ['exosuit', 'shinobi', 'cyberjacket', 'mechknight'];
  const backGears: CharacterBackGear[] = ['none', 'dual-katana', 'mech-wings', 'energy-cape', 'plasma-pack'];
  const auras: CharacterAura[] = ['none', 'lightning', 'inferno', 'void', 'cyber-grid'];
  return {
    skin: skin.hex,
    bgFrom: bg.from,
    bgTo: bg.to,
    hairStyle: pick(hairStyles),
    hairColor: pick(AVATAR_HAIR_COLORS).hex,
    eyeStyle: pick(eyeStyles),
    mouthStyle: pick(mouthStyles),
    accessory: pick(accessories),
    outfit: pick(outfits),
    outfitColor: pick(AVATAR_OUTFIT_COLORS),
    backGear: pick(backGears),
    aura: pick(auras),
    scar: Math.random() > 0.35,
    blush: false,
  };
}

export function buildAvatarSvg(cfg: AvatarConfig): string {
  const skin = escHex(cfg.skin, '#f7c9a6');
  const shade = getShadeForSkin(skin);
  const bgFrom = escHex(cfg.bgFrom, '#060913');
  const bgTo = escHex(cfg.bgTo, '#0891b2');
  const hair = escHex(cfg.hairColor, '#09090b');
  const outfit = escHex(cfg.outfitColor, '#0f172a');
  const neon = bgTo;
  const backGear = cfg.backGear ?? 'dual-katana';
  const aura = cfg.aura ?? 'lightning';

  // Background Aura Layer
  let auraSvg = '';
  if (aura === 'lightning') {
    auraSvg = `<path d="M24 38 L58 84 L38 88 L76 144 M296 34 L256 88 L278 92 L242 150" stroke="#22d3ee" stroke-width="3.5" fill="none" stroke-linecap="round" opacity="0.8"/>
      <circle cx="160" cy="145" r="126" fill="none" stroke="#22d3ee" stroke-width="1.5" stroke-dasharray="10 8" opacity="0.45"/>`;
  } else if (aura === 'inferno') {
    auraSvg = `<path d="M40 310 Q25 220 74 170 Q64 230 90 250 Z M280 310 Q295 220 246 170 Q256 230 230 250 Z" fill="#f97316" opacity="0.45"/>
      <circle cx="160" cy="160" r="120" fill="none" stroke="#ef4444" stroke-width="2.5" opacity="0.55"/>`;
  } else if (aura === 'void') {
    auraSvg = `<circle cx="160" cy="155" r="130" fill="none" stroke="#a855f7" stroke-width="3" stroke-dasharray="18 8" opacity="0.6"/>
      <circle cx="160" cy="155" r="102" fill="none" stroke="#e879f9" stroke-width="1.8" opacity="0.45"/>`;
  } else if (aura === 'cyber-grid') {
    auraSvg = `<g stroke="#22d3ee" stroke-width="1" opacity="0.24">
      <line x1="0" y1="64" x2="320" y2="64"/><line x1="0" y1="128" x2="320" y2="128"/><line x1="0" y1="192" x2="320" y2="192"/><line x1="0" y1="256" x2="320" y2="256"/>
      <line x1="64" y1="0" x2="64" y2="320"/><line x1="160" y1="0" x2="160" y2="320"/><line x1="256" y1="0" x2="256" y2="320"/>
    </g>`;
  }

  // Back Gear / Weapons Layer (behind torso & head)
  let backGearSvg = '';
  if (backGear === 'dual-katana') {
    backGearSvg = `<g>
      <polygon points="58,52 72,46 218,242 204,248" fill="#cbd5e1" stroke="#0f172a" stroke-width="2"/>
      <rect x="44" y="34" width="16" height="28" rx="4" transform="rotate(-38 52 48)" fill="#0f172a" stroke="${neon}" stroke-width="2"/>
      <polygon points="262,52 248,46 102,242 116,248" fill="#cbd5e1" stroke="#0f172a" stroke-width="2"/>
      <rect x="260" y="34" width="16" height="28" rx="4" transform="rotate(38 268 48)" fill="#0f172a" stroke="${neon}" stroke-width="2"/>
    </g>`;
  } else if (backGear === 'mech-wings') {
    backGearSvg = `<g>
      <polygon points="108,185 18,92 34,158 14,198 98,234" fill="#0f172a" stroke="${neon}" stroke-width="3"/>
      <polygon points="94,192 34,122 46,164 32,190" fill="${neon}" opacity="0.55"/>
      <polygon points="212,185 302,92 286,158 306,198 222,234" fill="#0f172a" stroke="${neon}" stroke-width="3"/>
      <polygon points="226,192 286,122 274,164 288,190" fill="${neon}" opacity="0.55"/>
    </g>`;
  } else if (backGear === 'energy-cape') {
    backGearSvg = `<path d="M98 182 L42 320 L278 320 L222 182 Z" fill="${outfit}" stroke="${neon}" stroke-width="3"/>
      <path d="M112 195 L72 320 L248 320 L208 195 Z" fill="#020617" opacity="0.55"/>`;
  } else if (backGear === 'plasma-pack') {
    backGearSvg = `<rect x="86" y="166" width="26" height="72" rx="8" fill="#0f172a" stroke="${neon}" stroke-width="3"/>
      <rect x="208" y="166" width="26" height="72" rx="8" fill="#0f172a" stroke="${neon}" stroke-width="3"/>
      <ellipse cx="99" cy="244" rx="8" ry="18" fill="${neon}" opacity="0.8"/>
      <ellipse cx="221" cy="244" rx="8" ry="18" fill="${neon}" opacity="0.8"/>`;
  }

  // Full / Half-Body Armor & Torso (shoulders, arms, tactical chestplate, belt)
  let outfitSvg = '';
  switch (cfg.outfit) {
    case 'shinobi':
      outfitSvg = `<g>
        <path d="M74 320 L86 208 C92 184 118 176 160 176 C202 176 228 184 234 208 L246 320 Z" fill="${outfit}" stroke="${neon}" stroke-width="2.5"/>
        <path d="M114 176 L160 248 L206 176" stroke="${neon}" stroke-width="4" fill="none"/>
        <rect x="104" y="256" width="112" height="16" rx="4" fill="#020617" stroke="${neon}" stroke-width="2"/>
        <circle cx="160" cy="264" r="7" fill="${neon}"/>
        <path d="M72 214 L52 320 M248 214 L268 320" stroke="#020617" stroke-width="18" stroke-linecap="round"/>
      </g>`;
      break;
    case 'mechknight':
      outfitSvg = `<g>
        <polygon points="56,220 96,174 224,174 264,220 250,320 70,320" fill="${outfit}" stroke="#cbd5e1" stroke-width="2.5"/>
        <polygon points="62,216 96,174 118,210 80,236" fill="#1e293b" stroke="${neon}" stroke-width="2"/>
        <polygon points="258,216 224,174 202,210 240,236" fill="#1e293b" stroke="${neon}" stroke-width="2"/>
        <polygon points="160,202 182,226 160,250 138,226" fill="${neon}" stroke="#fff" stroke-width="2"/>
        <line x1="110" y1="274" x2="210" y2="274" stroke="${neon}" stroke-width="4"/>
      </g>`;
      break;
    case 'cyberjacket':
      outfitSvg = `<g>
        <path d="M70 320 L86 204 C94 182 120 176 160 176 C200 176 226 182 234 204 L250 320 Z" fill="${outfit}" stroke="${neon}" stroke-width="2.5"/>
        <path d="M122 174 L106 144 L132 162 M198 174 L214 144 L188 162" fill="${outfit}" stroke="${neon}" stroke-width="2.5"/>
        <rect x="132" y="182" width="56" height="138" fill="#020617"/>
        <line x1="160" y1="194" x2="160" y2="320" stroke="${neon}" stroke-width="3" stroke-dasharray="10 6"/>
      </g>`;
      break;
    case 'exosuit':
    default:
      outfitSvg = `<g>
        <path d="M64 320 L80 202 C88 180 118 174 160 174 C202 174 232 180 240 202 L256 320 Z" fill="${outfit}" stroke="${neon}" stroke-width="2.5"/>
        <polygon points="82,192 124,180 130,224 88,226" fill="#020617" stroke="${neon}" stroke-width="2"/>
        <polygon points="238,192 196,180 190,224 232,226" fill="#020617" stroke="${neon}" stroke-width="2"/>
        <circle cx="160" cy="228" r="16" fill="#020617" stroke="${neon}" stroke-width="3"/>
        <circle cx="160" cy="228" r="7" fill="${neon}"/>
        <path d="M104 270 L216 270" stroke="${neon}" stroke-width="3.5" stroke-linecap="round"/>
      </g>`;
      break;
  }

  // Hair (focused around slightly higher heroic proportion head centered at y=118)
  const backHair =
    cfg.hairStyle === 'wavy'
      ? `<path d="M110 100 C104 156 106 184 122 198 L198 198 C214 184 216 156 210 100 Z" fill="${hair}"/>`
      : cfg.hairStyle === 'ponytail'
        ? `<ellipse cx="210" cy="112" rx="20" ry="38" transform="rotate(18 210 112)" fill="${hair}"/>`
        : '';

  let frontHair = '';
  switch (cfg.hairStyle) {
    case 'mohawk':
      frontHair = `<path d="M144 90 L148 34 L160 44 L172 34 L176 90 Z" fill="${hair}" stroke="${neon}" stroke-width="1.5"/>`;
      break;
    case 'buzz':
      frontHair = `<path d="M118 100 C120 66 138 56 160 56 C182 56 200 66 202 100 C192 86 176 82 160 82 C144 82 128 86 118 100 Z" fill="${hair}"/>`;
      break;
    case 'curly':
      frontHair = `<g fill="${hair}">
        <circle cx="126" cy="86" r="18"/><circle cx="144" cy="70" r="19"/><circle cx="164" cy="66" r="19"/>
        <circle cx="184" cy="72" r="18"/><circle cx="196" cy="90" r="16"/>
      </g>`;
      break;
    case 'swoop':
      frontHair = `<path d="M114 108 C114 60 142 52 168 54 C194 56 210 74 204 108 C196 92 182 84 164 88 C144 92 126 100 114 108 Z" fill="${hair}"/>`;
      break;
    case 'spiky':
    default:
      frontHair = `<path d="M114 108 L108 78 L124 82 L128 50 L146 68 L160 40 L174 68 L192 50 L196 82 L212 78 L206 108 C194 88 178 82 160 82 C142 82 126 88 114 108 Z" fill="${hair}"/>`;
      break;
  }

  // Eyes (predator/glowing options)
  let eyesSvg = '';
  if (cfg.eyeStyle === 'glow-cyan') {
    eyesSvg = `<polygon points="130,115 149,120 147,125 131,121" fill="#22d3ee"/><polygon points="190,115 171,120 173,125 189,121" fill="#22d3ee"/><circle cx="142" cy="120" r="2" fill="#fff"/><circle cx="178" cy="120" r="2" fill="#fff"/>`;
  } else if (cfg.eyeStyle === 'crimson-rage') {
    eyesSvg = `<polygon points="130,114 149,120 147,125 131,120" fill="#f43f5e"/><polygon points="190,114 171,120 173,125 189,120" fill="#f43f5e"/><circle cx="141" cy="120" r="2" fill="#fef08a"/><circle cx="179" cy="120" r="2" fill="#fef08a"/>`;
  } else if (cfg.eyeStyle === 'golden-apex') {
    eyesSvg = `<polygon points="130,115 149,120 147,125 131,121" fill="#facc15"/><polygon points="190,115 171,120 173,125 189,121" fill="#facc15"/><circle cx="142" cy="120" r="2" fill="#fff"/><circle cx="178" cy="120" r="2" fill="#fff"/>`;
  } else if (cfg.eyeStyle === 'visor-slit') {
    eyesSvg = `<rect x="128" y="114" width="64" height="10" rx="4" fill="#020617" stroke="${neon}" stroke-width="2"/><line x1="134" y1="119" x2="186" y2="119" stroke="${neon}" stroke-width="3"/>`;
  } else {
    eyesSvg = `<circle cx="141" cy="119" r="5.5" fill="#0f172a"/><circle cx="179" cy="119" r="5.5" fill="#0f172a"/><circle cx="143" cy="117" r="2" fill="#fff"/><circle cx="181" cy="117" r="2" fill="#fff"/>`;
  }

  const scarSvg = cfg.scar
    ? `<path d="M174 104 L184 134" stroke="#e11d48" stroke-width="2.6" stroke-linecap="round"/><path d="M176 114 L181 112 M178 122 L183 120" stroke="#e11d48" stroke-width="1.6"/>`
    : '';

  let mouthSvg = '';
  if (cfg.mouthStyle === 'fangs') {
    mouthSvg = `<path d="M144 140 L176 140 L172 149 L148 149 Z" fill="#020617"/><polygon points="148,140 151,147 154,140 M166,140 169,147 172,140" fill="#fff"/>`;
  } else if (cfg.mouthStyle === 'grin') {
    mouthSvg = `<path d="M143 139 Q160 154 177 139 Z" fill="#fff" stroke="#0f172a" stroke-width="2.4"/>`;
  } else {
    mouthSvg = `<path d="M146 142 Q162 145 175 137" stroke="#0f172a" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
  }

  // Headgear / Masks
  let accSvg = '';
  if (cfg.accessory === 'oni-mask') {
    accSvg = `<g>
      <polygon points="124,132 160,126 196,132 190,164 160,174 130,164" fill="#991b1b" stroke="#f43f5e" stroke-width="2"/>
      <polygon points="134,140 139,154 144,140 M176,140 181,154 186,140" fill="#fff"/>
    </g>`;
  } else if (cfg.accessory === 'cyber-visor') {
    accSvg = `<g>
      <polygon points="120,111 200,111 194,127 166,127 160,121 154,127 126,127" fill="${neon}" opacity="0.72" stroke="#ffffff" stroke-width="1.8"/>
    </g>`;
  } else if (cfg.accessory === 'hood') {
    accSvg = `<path d="M104 174 C100 72, 128 42, 160 42 C192 42, 220 72, 216 174 C206 116, 192 78, 160 78 C128 78, 114 116, 104 174 Z" fill="${outfit}" stroke="${neon}" stroke-width="2.4"/>`;
  } else if (cfg.accessory === 'plasma-crown' || cfg.accessory === 'crown') {
    accSvg = `<polygon points="126,64 134,34 148,50 160,26 172,50 186,34 194,64" fill="#facc15" stroke="#ea580c" stroke-width="2.4"/>`;
  } else if (cfg.accessory === 'sunglasses') {
    accSvg = `<g><rect x="125" y="111" width="31" height="17" rx="4" fill="#020617" stroke="${neon}" stroke-width="1.5"/><rect x="164" y="111" width="31" height="17" rx="4" fill="#020617" stroke="${neon}" stroke-width="1.5"/><line x1="156" y1="118" x2="164" y2="118" stroke="${neon}" stroke-width="2.5"/></g>`;
  } else if (cfg.accessory === 'headphones') {
    accSvg = `<g><path d="M112 118 C112 60, 208 60, 208 118" stroke="#020617" stroke-width="8" fill="none"/><rect x="104" y="106" width="16" height="32" rx="7" fill="${neon}" stroke="#020617" stroke-width="2.5"/><rect x="200" y="106" width="16" height="32" rx="7" fill="${neon}" stroke="#020617" stroke-width="2.5"/></g>`;
  } else if (cfg.accessory === 'halo') {
    accSvg = `<ellipse cx="160" cy="36" rx="40" ry="9" fill="none" stroke="#f97316" stroke-width="5"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320" width="320" height="320">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bgFrom}"/>
        <stop offset="100%" stop-color="${bgTo}"/>
      </linearGradient>
    </defs>
    <rect width="320" height="320" fill="url(#bg)"/>
    ${auraSvg}
    ${backGearSvg}
    ${backHair}
    ${outfitSvg}
    <rect x="144" y="152" width="32" height="32" rx="10" fill="${shade}"/>
    <circle cx="115" cy="122" r="11" fill="${skin}"/>
    <circle cx="205" cy="122" r="11" fill="${skin}"/>
    <path d="M116 112 C116 74, 204 74, 204 112 L198 148 L160 166 L122 148 Z" fill="${skin}"/>
    ${scarSvg}
    ${eyesSvg}
    ${mouthSvg}
    ${frontHair}
    ${accSvg}
  </svg>`;
}

export function avatarSvgToSafeDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export async function renderAvatarConfigToJpeg(cfg: AvatarConfig): Promise<string> {
  const svg = buildAvatarSvg(cfg);
  const svgUrl = avatarSvgToSafeDataUrl(svg);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not render character preview.'));
    el.src = svgUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = 280;
  canvas.height = 280;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported on this browser.');
  ctx.drawImage(img, 0, 0, 280, 280);
  const out = canvas.toDataURL('image/jpeg', 0.85);
  if (out.length > MAX_AVATAR_DATA_URL_LENGTH) {
    return canvas.toDataURL('image/jpeg', 0.65);
  }
  return out;
}
