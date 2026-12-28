// Tarjeta PNG compartible (1080 × 1350), dibujada en canvas con el tema actual.
import type { View } from './engine';
import { ribbonName } from './ribbons';
import { countryInfo, getLang, money, num, t } from './i18n';

interface Palette {
  bg: string;
  card: string;
  ink: string;
  muted: string;
  accent: string;
  accentInk: string;
  soft: string;
  line: string;
}

const LIGHT: Palette = { bg: '#EAF0E4', card: '#FBFCF7', ink: '#16211B', muted: '#55635B', accent: '#C8401F', accentInk: '#FFFFFF', soft: '#EDF1E7', line: 'rgba(22,33,27,0.16)' };
const DARK: Palette = { bg: '#0F1613', card: '#17211C', ink: '#F1F5EC', muted: '#A7B3AA', accent: '#FF8A5B', accentInk: '#2A1207', soft: '#1F2B25', line: 'rgba(241,245,236,0.2)' };

export const CARD_W = 1080;
export const CARD_H = 1350;

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function lifeEpitaph(view: View, lang: 'es' | 'en'): string {
  const country = countryInfo(view.country).name[lang];
  const job = jobTitle(view);
  const nw = money(view.net_worth, view.country, lang);
  const kids = view.summary?.children ?? 0;
  if (lang === 'en') {
    const careerPart = job ? `worked as ${job}` : 'lived on their own terms';
    const kidsPart = kids > 0 ? `, raised ${kids} ${kids === 1 ? 'child' : 'children'}` : '';
    return `Lived ${view.age} years in ${country}, ${careerPart}${kidsPart}, and left ${nw}.`;
  }
  const careerPart = job ? `llegó a ${job}` : 'vivió a su manera';
  const kidsPart = kids > 0 ? `, tuvo ${kids} ${kids === 1 ? 'hijo' : 'hijos'}` : '';
  return `Vivió ${view.age} años en ${country}, ${careerPart}${kidsPart} y dejó ${nw}.`;
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(out + '…').width > maxWidth) out = out.slice(0, -1);
  return out.trimEnd() + '…';
}

export function jobTitle(view: View): string {
  const career = view.job?.career ?? view.summary?.career ?? null;
  const level = view.job?.level ?? view.summary?.career_level ?? 0;
  if (!career) return '';
  const base = t('career.' + career);
  let name = base;
  if (career === 'politician' && level >= 6) name = t('title.president');
  else if (career === 'politician' && level === 5) name = t('title.minister');
  const levelLabel = t('jobLevel.' + Math.min(level, 8));
  return `${name} · ${levelLabel}`;
}

/** Dibuja la tarjeta y la devuelve. `ribbons` son ids ya desbloqueados. */
export function drawShareCard(canvas: HTMLCanvasElement, view: View, ribbonIds: string[], theme: 'light' | 'dark'): void {
  const lang = getLang();
  const p = theme === 'dark' ? DARK : LIGHT;
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const display = '"Bricolage Grotesque Variable", "Bricolage Grotesque", system-ui, sans-serif';
  const body = '"Instrument Sans Variable", "Instrument Sans", system-ui, sans-serif';

  // fondo
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  ctx.fillStyle = p.line;
  for (let y = 40; y < CARD_H; y += 56) {
    for (let x = 28 + ((y / 56) % 2 === 0 ? 0 : 28); x < CARD_W; x += 56) {
      ctx.beginPath();
      ctx.arc(x, y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ticket
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.18)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = p.card;
  roundRect(ctx, 60, 60, 960, 1230, 36);
  ctx.fill();
  ctx.restore();

  // muescas de troquel
  const perfY = 392;
  ctx.fillStyle = p.bg;
  ctx.beginPath();
  ctx.arc(60, perfY, 26, 0, Math.PI * 2);
  ctx.arc(1020, perfY, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = p.line;
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 12]);
  ctx.beginPath();
  ctx.moveTo(102, perfY);
  ctx.lineTo(978, perfY);
  ctx.stroke();
  ctx.setLineDash([]);

  // cabecera con logo
  ctx.fillStyle = p.accent;
  roundRect(ctx, 104, 104, 58, 58, 18);
  ctx.fill();
  ctx.strokeStyle = p.accentInk;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.arc(133, 133, 16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(133, 117);
  ctx.lineTo(133, 123);
  ctx.moveTo(133, 133);
  ctx.lineTo(141, 139);
  ctx.stroke();
  ctx.fillStyle = p.ink;
  ctx.font = `600 46px ${display}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('vidasim', 182, 134);
  ctx.fillStyle = p.muted;
  ctx.font = `500 27px ${body}`;
  ctx.textAlign = 'right';
  ctx.fillText(t('summary.title'), 974, 134);
  ctx.textAlign = 'left';

  // sello de edad
  const sx = 272;
  const sy = 580;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(-0.12);
  ctx.fillStyle = p.accent;
  ctx.beginPath();
  ctx.arc(0, 0, 142, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = p.accentInk;
  ctx.lineWidth = 4;
  ctx.setLineDash([4, 10]);
  ctx.beginPath();
  ctx.arc(0, 0, 124, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = p.accentInk;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 150px ${display}`;
  ctx.fillText(String(view.age), 0, -8);
  ctx.font = `600 30px ${body}`;
  ctx.fillText(t('game.age', { n: '' }).trim(), 0, 88);
  ctx.restore();

  // epitafio / resumen en la cabecera del ticket
  ctx.fillStyle = p.ink;
  ctx.font = `500 32px ${body}`;
  ctx.textBaseline = 'alphabetic';
  const epitaphLines = wrapText(ctx, lifeEpitaph(view, lang), 860);
  epitaphLines.forEach((line, idx) => {
    ctx.fillText(line, 108, 236 + idx * 44);
  });

  // nombre y oficio
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = p.ink;
  const fullName = `${view.name} ${view.surname}`.trim();
  let nameSize = 62;
  ctx.font = `600 ${nameSize}px ${display}`;
  while (nameSize > 42 && ctx.measureText(fullName).width > 510) {
    nameSize -= 4;
    ctx.font = `600 ${nameSize}px ${display}`;
  }
  ctx.fillText(fullName, 456, 552);
  ctx.fillStyle = p.muted;
  ctx.font = `500 31px ${body}`;
  const job = jobTitle(view) || t('summary.noJob');
  ctx.fillText(fitText(ctx, job, 500), 456, 602);
  ctx.font = `500 27px ${body}`;
  ctx.fillText(`${t('summary.generation', { n: view.generation })} · ${countryInfo(view.country).name[lang]}`, 456, 646);

  // filas de datos
  const rows: [string, string][] = [
    [t('summary.cause'), view.death ? t('cause.' + view.death.cause) : '—'],
    [t('summary.netWorth'), money(view.net_worth, view.country, lang)],
    [t('summary.children'), view.summary ? num(view.summary.children, lang) : '—'],
    [t('summary.scoreLabel'), view.summary ? num(view.summary.score, lang) : '—'],
  ];
  rows.forEach(([label, value], i) => {
    const y = 790 + i * 84;
    ctx.fillStyle = p.muted;
    ctx.font = `500 25px ${body}`;
    ctx.fillText(label, 108, y);
    ctx.fillStyle = p.ink;
    ctx.font = `600 36px ${display}`;
    ctx.textAlign = 'right';
    ctx.fillText(fitText(ctx, value, 470), 972, y + 2);
    ctx.textAlign = 'left';
    ctx.strokeStyle = p.line;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(108, y + 26);
    ctx.lineTo(972, y + 26);
    ctx.stroke();
  });

  // logros
  ctx.fillStyle = p.muted;
  ctx.font = `500 25px ${body}`;
  ctx.fillText(t('summary.ribbons'), 108, 1148);
  const shown = ribbonIds.slice(0, 3);
  if (shown.length === 0) {
    ctx.fillStyle = p.soft;
    roundRect(ctx, 108, 1168, 560, 58, 29);
    ctx.fill();
    ctx.fillStyle = p.muted;
    ctx.font = `500 26px ${body}`;
    ctx.fillText(t('summary.noRibbons'), 136, 1206);
  } else {
    let x = 108;
    ctx.font = `600 26px ${body}`;
    for (const id of shown) {
      const name = fitText(ctx, ribbonName(id, lang), 300);
      const w = ctx.measureText(name).width + 70;
      if (x + w > 976) break;
      ctx.fillStyle = p.soft;
      roundRect(ctx, x, 1168, w, 58, 29);
      ctx.fill();
      ctx.fillStyle = p.accent;
      ctx.beginPath();
      ctx.arc(x + 32, 1197, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.ink;
      ctx.fillText(name, x + 52, 1207);
      x += w + 14;
    }
  }

  // pie
  ctx.fillStyle = p.muted;
  ctx.font = `500 23px ${body}`;
  ctx.textAlign = 'center';
  ctx.fillText(t('home.footer'), CARD_W / 2, 1272);
}

export function cardBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('canvas'))), 'image/png');
  });
}
