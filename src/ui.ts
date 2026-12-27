// Iconos SVG propios (trazo uniforme), logo y retrato del personaje por etapa.
const P: Record<string, string> = {
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14c1 1.5 2.4 2 4 2s3-.5 4-2"/><path d="M9 9.5h.01M15 9.5h.01"/>',
  heart: '<path d="M12 20.5C7 17 4 14 4 10.5A4.5 4.5 0 0 1 12 7.8 4.5 4.5 0 0 1 20 10.5c0 3.5-3 6.5-8 10z"/>',
  brain: '<path d="M12 5a3 3 0 0 0-6 0 3.2 3.2 0 0 0-2 5.5A3.2 3.2 0 0 0 7 16.5 3 3 0 0 0 12 18zM12 5a3 3 0 0 1 6 0 3.2 3.2 0 0 1 2 5.5 3.2 3.2 0 0 1-3 6A3 3 0 0 1 12 18z"/><path d="M12 5v13"/>',
  sparkle: '<path d="M11 3l1.7 4.8L17.5 9.5l-4.8 1.7L11 16l-1.7-4.8L4.5 9.5l4.8-1.7z"/><path d="M18.5 15l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
  badge: '<circle cx="12" cy="12" r="8"/><path d="M12 8l1.2 2.4 2.6.4-1.9 1.8.5 2.6L12 14l-2.4 1.2.5-2.6-1.9-1.8 2.6-.4z"/>',
  flame: '<path d="M12 3c.5 3 4.5 4.5 4.5 9a4.5 4.5 0 0 1-9 0c0-2 1-3 2-4 .5 1.5 1.5 2 2 3 .5-2.5-1-5 .5-8z"/>',
  coins: '<circle cx="9" cy="9" r="5"/><path d="M15.5 6.5a5 5 0 1 1-3.2 9.4"/><path d="M9 7v4M7.5 8.5h3"/>',
  home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  play: '<path d="M8 5.5v13l11-6.5z"/>',
  users: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3 2.5-5 6-5s6 2 6 5"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14c2.6.3 4.5 2.2 4.5 5"/>',
  wallet: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/><circle cx="16" cy="14" r="1.5"/>',
  graduation: '<path d="M2.5 9L12 4.5 21.5 9 12 13.5z"/><path d="M6 11.5V16c2 1.5 4 2 6 2s4-.5 6-2v-4.5"/><path d="M21.5 9v5"/>',
  briefcase: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/><path d="M3 13h18"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4"/><path d="M12 13v4M9 20h6M10 17h4"/>',
  arrowLeft: '<path d="M14 6l-6 6 6 6"/>',
  arrowRight: '<path d="M10 6l6 6-6 6"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  book: '<path d="M5 4h13a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2z"/><path d="M5 17a2 2 0 0 1 2-2h13"/><path d="M9 8h7"/>',
  dumbbell: '<path d="M7 9v6M17 9v6M4 10v4M20 10v4M7 12h10"/>',
  stethoscope: '<path d="M6 3v5a4 4 0 0 0 8 0V3"/><path d="M10 12v3a4 4 0 0 0 8 0v-2"/><circle cx="18" cy="9" r="2"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4 6.5 6.5 0 0 0 20 14.5z"/>',
  plane: '<path d="M21 3L3 10.5l6.5 2.5L12 20l3-6.5z"/><path d="M9.5 13L21 3"/>',
  coffee: '<path d="M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10h2a2.5 2.5 0 0 1 0 5h-2"/><path d="M8 3v3M12 3v3"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2 0-1.5 1-2 2-2h2a3 3 0 0 0 3-3c0-5-4-9-9-9z"/><circle cx="8" cy="10" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="16" cy="10" r="1"/>',
  leaf: '<path d="M5 19c0-8 5-13 14-14 0 9-4 14-11 14-1 0-3 1-3 0z"/><path d="M5 19c3-4 6-6 10-8"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>',
  car: '<path d="M4 16v-3l2-5h12l2 5v3"/><path d="M3 16h18v3H3z"/><circle cx="7.5" cy="19.5" r="1.5"/><circle cx="16.5" cy="19.5" r="1.5"/>',
  crown: '<path d="M4 18h16M4 18L3 8l5 3 4-6 4 6 5-3-1 10"/>',
  shield: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/>',
  medal: '<circle cx="12" cy="9" r="5"/><path d="M9 13.5L7 21l5-2.5L17 21l-2-7.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
};

export type IconName = keyof typeof P | string;

export function icon(name: string, size = 20): string {
  const body = P[name] ?? P.badge;
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] ?? ch);
}

/** Marca de vidasim: un reloj de años con una muesca. */
export function logoMark(size = 36): string {
  return `<svg class="logo-mark" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
    <rect x="2" y="2" width="44" height="44" rx="14" fill="var(--accent)"/>
    <circle cx="24" cy="24" r="12.5" fill="none" stroke="var(--accent-ink)" stroke-width="3.2"/>
    <path d="M24 11.5v4" stroke="var(--accent-ink)" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M24 24l6.5 4.5" stroke="var(--accent-ink)" stroke-width="3.2" stroke-linecap="round"/>
    <circle cx="24" cy="24" r="2.6" fill="var(--accent-ink)"/>
  </svg>`;
}

export function wordmark(size: 'sm' | 'md' | 'lg' = 'md'): string {
  return `<span class="wordmark wordmark-${size}" translate="no">vidasim</span>`;
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const SKINS = ['#F2C9A0', '#E3AC80', '#C08560', '#96613F', '#F6D6B8'];
const HAIRS = ['#2B2118', '#5A3A22', '#C9973F', '#8E8E8E', '#1E1E1E', '#7A3B1E'];
const SHIRTS = ['#C8401F', '#2F6F6B', '#D9A02B', '#4F63B8', '#7B4EA3', '#3C7A4E'];

/** Retrato sencillo del personaje según la etapa. Decorativo: lleva aria-hidden. */
export function characterSvg(stage: string, seedKey: string): string {
  const h = hashStr(seedKey);
  const skin = SKINS[h % SKINS.length];
  const hair = HAIRS[(h >> 3) % HAIRS.length];
  const shirt = SHIRTS[(h >> 6) % SHIRTS.length];
  const ink = 'var(--ink)';
  const eye = (cx: number, cy: number, r = 3.4) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${ink}"/>`;
  const smile = (cx: number, cy: number, w = 18) => `<path d="M${cx - w / 2} ${cy}q${w / 2} ${w * 0.45} ${w} 0" fill="none" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>`;
  let body = '';

  if (stage === 'baby') {
    body = `
      <ellipse cx="100" cy="182" rx="52" ry="7" fill="var(--char-shadow)"/>
      <rect x="64" y="128" width="72" height="50" rx="24" fill="${shirt}"/>
      <circle cx="100" cy="92" r="40" fill="${skin}"/>
      <path d="M92 54c2-8 10-10 16-6" fill="none" stroke="${hair}" stroke-width="6" stroke-linecap="round"/>
      ${eye(86, 88)}${eye(114, 88)}
      <ellipse cx="74" cy="104" rx="6" ry="4" fill="#E98C7A" opacity=".55"/><ellipse cx="126" cy="104" rx="6" ry="4" fill="#E98C7A" opacity=".55"/>
      <circle cx="100" cy="106" r="8" fill="#F2B441" stroke="${ink}" stroke-width="2.5"/><circle cx="100" cy="106" r="3" fill="${ink}"/>`;
  } else if (stage === 'retired') {
    body = `
      <ellipse cx="100" cy="186" rx="46" ry="7" fill="var(--char-shadow)"/>
      <rect x="68" y="110" width="64" height="74" rx="22" fill="${shirt}"/>
      <path d="M140 128l8 58" stroke="#6B4A2F" stroke-width="6" stroke-linecap="round"/><path d="M140 128c0-8-10-8-10 0" fill="none" stroke="#6B4A2F" stroke-width="6" stroke-linecap="round"/>
      <circle cx="100" cy="74" r="27" fill="${skin}"/>
      <path d="M73 72c0-18 12-29 27-29s27 11 27 29c-8-6-16-8-27-8s-19 2-27 8z" fill="#B9BEC2"/>
      <circle cx="88" cy="72" r="9" fill="none" stroke="${ink}" stroke-width="3"/><circle cx="112" cy="72" r="9" fill="none" stroke="${ink}" stroke-width="3"/><path d="M97 72h6" stroke="${ink}" stroke-width="3"/>
      ${smile(100, 89, 16)}
      <path d="M84 110l8 22 8-22 8 22 8-22" fill="none" stroke="var(--accent-soft)" stroke-width="4" stroke-linecap="round"/>`;
  } else {
    const tall = stage === 'adult' || stage === 'youth' || stage === 'teen';
    const bodyY = tall ? 106 : 116;
    const bodyX = tall ? 70 : 68;
    const bodyW = tall ? 60 : 64;
    const bodyH = 190 - bodyY;
    const headCy = tall ? 70 : 78;
    const headR = tall ? 27 : 31;
    const hairCap = `<path d="M${100 - headR} ${headCy - 2}c0-${Math.round(headR * 0.75)} ${Math.round(headR * 0.45)}-${Math.round(headR * 1.05)} ${headR}-${Math.round(headR * 1.05)}s${headR} ${Math.round(headR * 0.3)} ${headR} ${Math.round(headR * 1.05)}c-8-6-17-8-${headR}-8s-${headR - 8} 2-${headR} 8z" fill="${hair}"/>`;
    const legs = `<rect x="${100 - 20}" y="176" width="14" height="14" rx="4" fill="${ink}" opacity=".7"/><rect x="${100 + 6}" y="176" width="14" height="14" rx="4" fill="${ink}" opacity=".7"/>`;
    let extra = '';
    if (stage === 'school') {
      extra = `<rect x="126" y="120" width="26" height="44" rx="9" fill="#E8B23A" stroke="${ink}" stroke-width="2.5"/><path d="M126 134h26" stroke="${ink}" stroke-width="2.5"/>
        <rect x="50" y="138" width="24" height="28" rx="3" fill="#F7F4EA" stroke="${ink}" stroke-width="2.5"/><path d="M56 146h12M56 152h12M56 158h8" stroke="${ink}" stroke-width="2"/>`;
    } else if (stage === 'teen') {
      extra = `<path d="M${100 - headR - 5} ${headCy}c0-${headR + 8} ${headR + 5}-${headR + 9} ${headR + 5}-${headR + 9}" fill="none" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>
        <path d="M${100 + headR + 5} ${headCy}c0-${headR + 8}-${headR + 5}-${headR + 9}-${headR + 5}-${headR + 9}" fill="none" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>
        <rect x="${100 - headR - 12}" y="${headCy - 2}" width="11" height="22" rx="5" fill="var(--accent)"/><rect x="${100 + headR + 1}" y="${headCy - 2}" width="11" height="22" rx="5" fill="var(--accent)"/>
        <path d="M${100 - 15} 124v18M${100 + 15} 124v18" stroke="var(--accent-soft)" stroke-width="4" stroke-linecap="round"/>`;
    } else if (stage === 'youth') {
      extra = `<path d="M${100 - 30} ${headCy - headR + 2}l30-15 30 15-30 14z" fill="${ink}"/><path d="M${100 + 28} ${headCy - headR + 4}v16" stroke="#E8B23A" stroke-width="4" stroke-linecap="round"/><circle cx="${100 + 28}" cy="${headCy - headR + 22}" r="4" fill="#E8B23A"/>
        <path d="M${100 - 14} 112v20M${100 + 14} 112v20" stroke="var(--accent-soft)" stroke-width="4" stroke-linecap="round"/>`;
    } else if (stage === 'adult') {
      extra = `<path d="M${100 - 13} 106l13 24 13-24z" fill="#F7F4EA"/><path d="M96 113l4-4 4 4-2 26-2 6-2-6z" fill="#7A1F0C"/>
        <rect x="128" y="144" width="32" height="24" rx="5" fill="#6B4A2F"/><path d="M136 144v-6a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v6" fill="none" stroke="#6B4A2F" stroke-width="4"/>`;
    } else if (stage === 'child') {
      extra = `<path d="M${100 - 22} 158c0-8 6-10 6-16" fill="none" stroke="var(--accent-soft)" stroke-width="4" stroke-linecap="round"/>`;
    }
    body = `
      <ellipse cx="100" cy="190" rx="44" ry="6" fill="var(--char-shadow)"/>
      ${legs}
      <rect x="${bodyX}" y="${bodyY}" width="${bodyW}" height="${bodyH}" rx="20" fill="${shirt}"/>
      <circle cx="100" cy="${headCy}" r="${headR}" fill="${skin}"/>
      ${hairCap}
      ${eye(100 - 10, headCy + 2)}${eye(100 + 10, headCy + 2)}
      ${stage === 'teen' ? `<path d="M${100 - 8} ${headCy + 15}h16" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>` : smile(100, headCy + 13, 16)}
      ${extra}`;
  }

  return `<svg class="character" viewBox="0 0 200 200" role="presentation" aria-hidden="true" focusable="false">
    <rect x="0" y="0" width="200" height="200" rx="28" fill="var(--char-bg)"/>
    <circle cx="160" cy="40" r="22" fill="var(--char-deco)" opacity=".55"/>
    <circle cx="34" cy="164" r="12" fill="var(--char-deco)" opacity=".45"/>
    ${body}
  </svg>`;
}
