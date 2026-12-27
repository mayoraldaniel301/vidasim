// Genera los iconos PNG de la PWA a partir del sello de vidasim (usa el Chromium de Playwright).
// Uso: node scripts/make-icons.mjs
import { chromium } from '@playwright/test';
import { mkdirSync, existsSync } from 'node:fs';

const out = 'public/icons';
mkdirSync(out, { recursive: true });

const mark = (ink, bg, pad) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" fill="${bg}"/>
  <rect x="${pad}" y="${pad}" width="${512 - pad * 2}" height="${512 - pad * 2}" rx="${(512 - pad * 2) * 0.28}" fill="#C8401F"/>
  <g transform="translate(256 256) scale(${(512 - pad * 2) / 48 * 0.86 / 48}) translate(-24 -24)">
    <circle cx="24" cy="24" r="12.5" fill="none" stroke="${ink}" stroke-width="3.2"/>
    <path d="M24 11.5v4" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M24 24l6.5 4.5" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>
    <circle cx="24" cy="24" r="2.6" fill="${ink}"/>
  </g>
</svg>`;

const jobs = [
  { file: 'icon-192.png', size: 192, html: mark('#FFFFFF', '#EAF0E4', 16) },
  { file: 'icon-512.png', size: 512, html: mark('#FFFFFF', '#EAF0E4', 32) },
  { file: 'icon-maskable-512.png', size: 512, html: mark('#FFFFFF', '#C8401F', 96).replace(/<rect x="96"[^>]*\/>/, '') },
  { file: 'apple-touch-icon.png', size: 180, html: mark('#FFFFFF', '#EAF0E4', 12) },
];

const winChrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await chromium.launch(existsSync(winChrome) ? { executablePath: winChrome } : { channel: 'chrome' });
for (const j of jobs) {
  const page = await browser.newPage({ viewport: { width: j.size, height: j.size }, deviceScaleFactor: 1 });
  await page.setContent(`<html><body style="margin:0;background:transparent">${j.html.replace('<svg ', `<svg style="width:${j.size}px;height:${j.size}px;display:block" `)}</body></html>`);
  const svg = page.locator('svg');
  await svg.screenshot({ path: `${out}/${j.file}`, omitBackground: false });
  await page.close();
  console.log('✓', j.file);
}
await browser.close();
