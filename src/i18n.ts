import { esUi } from './locales/es-ui';
import { esDomain } from './locales/es-domain';
import { enUi } from './locales/en-ui';
import { enDomain } from './locales/en-domain';

export type Lang = 'es' | 'en';
export type Dict = Record<string, string>;

export const ES: Dict = { ...esUi, ...esDomain };
export const EN: Dict = { ...enUi, ...enDomain };

export interface CountryInfo {
  code: string;
  name: { es: string; en: string };
  cost: number;
  lifeExp: number;
  currency: string;
  econ: number; // 0..4
  locale: string;
}

export const COUNTRIES: CountryInfo[] = [
  { code: 'ES', name: { es: 'España', en: 'Spain' }, cost: 1.0, lifeExp: 83.5, currency: 'EUR', econ: 3, locale: 'es-ES' },
  { code: 'MX', name: { es: 'México', en: 'Mexico' }, cost: 0.55, lifeExp: 75.5, currency: 'MXN', econ: 2, locale: 'es-MX' },
  { code: 'AR', name: { es: 'Argentina', en: 'Argentina' }, cost: 0.5, lifeExp: 77.0, currency: 'ARS', econ: 2, locale: 'es-AR' },
  { code: 'US', name: { es: 'Estados Unidos', en: 'United States' }, cost: 1.45, lifeExp: 79.0, currency: 'USD', econ: 4, locale: 'en-US' },
  { code: 'DE', name: { es: 'Alemania', en: 'Germany' }, cost: 1.15, lifeExp: 81.3, currency: 'EUR', econ: 4, locale: 'de-DE' },
  { code: 'FR', name: { es: 'Francia', en: 'France' }, cost: 1.1, lifeExp: 82.8, currency: 'EUR', econ: 3, locale: 'fr-FR' },
  { code: 'JP', name: { es: 'Japón', en: 'Japan' }, cost: 1.05, lifeExp: 84.5, currency: 'JPY', econ: 4, locale: 'ja-JP' },
  { code: 'NG', name: { es: 'Nigeria', en: 'Nigeria' }, cost: 0.3, lifeExp: 63.0, currency: 'NGN', econ: 1, locale: 'en-NG' },
  { code: 'IN', name: { es: 'India', en: 'India' }, cost: 0.35, lifeExp: 70.0, currency: 'INR', econ: 1, locale: 'en-IN' },
  { code: 'BR', name: { es: 'Brasil', en: 'Brazil' }, cost: 0.55, lifeExp: 76.0, currency: 'BRL', econ: 2, locale: 'pt-BR' },
];

export function countryInfo(code: string): CountryInfo {
  return COUNTRIES.find((c) => c.code === code) ?? COUNTRIES[0];
}

export function countryName(code: string, lang: Lang): string {
  return countryInfo(code).name[lang];
}

let current: Lang = 'es';

export function getLang(): Lang {
  return current;
}

export function setLang(lang: Lang): void {
  current = lang;
  if (typeof document !== 'undefined') document.documentElement.lang = lang;
}

export function dictFor(lang: Lang): Dict {
  return lang === 'es' ? ES : EN;
}

export function hasKey(key: string, lang: Lang = current): boolean {
  return key in dictFor(lang);
}

/** Traduce una clave. Si falta, devuelve la propia clave para que se note. */
export function t(key: string, params?: Record<string, string | number>): string {
  const dict = dictFor(current);
  const raw = dict[key] ?? ES[key] ?? key;
  if (!params) return raw;
  return raw.replace(/\{(\w+)\}/g, (_, k: string) => (k in params ? String(params[k]) : `{${k}}`));
}

/** Moneda local del país, sin decimales. Usa formato compacto para cifras enormes. */
export function money(amount: number, country: string, lang: Lang = current): string {
  const c = countryInfo(country);
  const locale = lang === 'es' ? 'es-ES' : 'en-US';
  const compact = Math.abs(amount) >= 10_000_000;
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: c.currency,
      maximumFractionDigits: 0,
      notation: compact ? 'compact' : 'standard',
    }).format(Math.round(amount));
  } catch {
    return `${Math.round(amount)} ${c.currency}`;
  }
}

export function num(n: number, lang: Lang = current): string {
  return new Intl.NumberFormat(lang === 'es' ? 'es-ES' : 'en-US').format(n);
}

/** Fecha larga legible a partir de YYYY-MM-DD (sin zonas horarias). */
export function prettyDate(iso: string, lang: Lang = current): string {
  const [y, m, d] = iso.split('-').map((x) => parseInt(x, 10));
  if (!y || !m || !d) return iso;
  try {
    return new Intl.DateTimeFormat(lang === 'es' ? 'es-ES' : 'en-US', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d)));
  } catch {
    return iso;
  }
}

/** Unidad monetaria equivalente a 1.000 unidades locales (para umbrales de logros). */
export function unitFor(country: string): number {
  return 1000 * countryInfo(country).cost;
}
