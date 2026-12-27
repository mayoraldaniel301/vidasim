// Guardado local con versión, migración, varias vidas, exportar e importar.
import type { View } from './engine';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type Theme = 'light' | 'dark';
export type LangCode = 'es' | 'en';

export interface Settings {
  theme: Theme;
  lang: LangCode;
  textSize: 0 | 1 | 2;
  contrast: boolean;
  sound: boolean;
  haptics: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'light',
  lang: 'es',
  textSize: 0,
  contrast: false,
  sound: true,
  haptics: true,
};

export interface SaveMeta {
  name: string;
  surname: string;
  age: number;
  alive: boolean;
  year: number;
  country: string;
  stage: string;
  generation: number;
  challenge: string | null;
  daily: string | null;
  netWorth: number;
  cause: string | null;
  counted: boolean;
}

export interface SaveSlot {
  id: string;
  createdAt: number;
  updatedAt: number;
  /** Salida de engine.save(): JSON {version, state}. */
  engine: string;
  meta: SaveMeta;
}

export interface DailyRun {
  name: string;
  age: number;
  score: number;
  cause: string;
  at: number;
}

export interface Meta {
  version: number;
  ribbons: string[];
  lives: number;
  totalAge: number;
  causes: Record<string, number>;
  careers: Record<string, number>;
  challenges: Record<string, { done: boolean; best: number }>;
  daily: Record<string, DailyRun[]>;
}

export const KEYS = {
  saves: 'vidasim.saves.v2',
  legacySaves: 'vidasim.saves.v1',
  settings: 'vidasim.settings.v2',
  legacySettings: 'vidasim.settings.v1',
  meta: 'vidasim.meta.v1',
};

export const SAVES_VERSION = 2;

export function emptyMeta(): Meta {
  return { version: 1, ribbons: [], lives: 0, totalAge: 0, causes: {}, careers: {}, challenges: {}, daily: {} };
}

function storage(): StorageLike | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

function readJson<T>(st: StorageLike | null, key: string): T | null {
  if (!st) return null;
  try {
    const raw = st.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJson(st: StorageLike | null, key: string, value: unknown): void {
  if (!st) return;
  try {
    st.setItem(key, JSON.stringify(value));
  } catch {
    /* cuota llena o modo privado: la partida sigue en memoria */
  }
}

// ------------------------------------------------------------------ ajustes

export function loadSettings(st: StorageLike | null = storage()): Settings {
  const raw = readJson<Partial<Settings>>(st, KEYS.settings) ?? readJson<Partial<Settings>>(st, KEYS.legacySettings) ?? {};
  const s: Settings = { ...DEFAULT_SETTINGS };
  if (raw.theme === 'dark' || raw.theme === 'light') s.theme = raw.theme;
  if (raw.lang === 'es' || raw.lang === 'en') s.lang = raw.lang;
  if (raw.textSize === 0 || raw.textSize === 1 || raw.textSize === 2) s.textSize = raw.textSize;
  s.contrast = Boolean(raw.contrast);
  if (typeof raw.sound === 'boolean') s.sound = raw.sound;
  if (typeof raw.haptics === 'boolean') s.haptics = raw.haptics;
  return s;
}

export function saveSettings(settings: Settings, st: StorageLike | null = storage()): void {
  writeJson(st, KEYS.settings, settings);
}

// ------------------------------------------------------------------ vidas

/** Construye los metadatos de una vida a partir de la vista del motor. */
export function metaFromView(v: View, counted = false): SaveMeta {
  return {
    name: v.name,
    surname: v.surname,
    age: v.age,
    alive: v.alive,
    year: v.year,
    country: v.country,
    stage: v.stage,
    generation: v.generation,
    challenge: v.challenge,
    daily: v.daily,
    netWorth: v.net_worth,
    cause: v.death?.cause ?? null,
    counted,
  };
}

interface SavesEnvelope {
  version: number;
  lastId: string | null;
  saves: SaveSlot[];
}

function parseEngine(engineJson: string): { state?: Record<string, unknown> } | null {
  try {
    const parsed = JSON.parse(engineJson) as { state?: Record<string, unknown> };
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function metaFromEngine(engineJson: string): SaveMeta | null {
  const parsed = parseEngine(engineJson);
  const s = parsed?.state;
  if (!s) return null;
  const num = (k: string, d = 0) => (typeof s[k] === 'number' ? (s[k] as number) : d);
  const str = (k: string, d = '') => (typeof s[k] === 'string' ? (s[k] as string) : d);
  const death = s.death as { cause?: string } | null | undefined;
  return {
    name: str('name', '?'),
    surname: str('surname', ''),
    age: num('age'),
    alive: Boolean(s.alive),
    year: num('year'),
    country: str('country', 'ES'),
    stage: str('stage', 'baby'),
    generation: num('generation', 1),
    challenge: typeof s.challenge === 'string' ? s.challenge : null,
    daily: typeof s.daily === 'string' ? s.daily : null,
    netWorth: num('money'),
    cause: death?.cause ?? null,
    counted: false,
  };
}

/** Migra el formato antiguo (v1: lista de partidas del motor) al sobre v2. */
function migrateLegacy(raw: unknown): SaveSlot[] {
  if (!Array.isArray(raw)) return [];
  const now = Date.now();
  const out: SaveSlot[] = [];
  raw.forEach((item, i) => {
    if (!item || typeof item !== 'object') return;
    const rec = item as Record<string, unknown>;
    let engineJson: string | null = null;
    if (typeof rec.engine === 'string') engineJson = rec.engine;
    else if (rec.state && typeof rec.state === 'object') engineJson = JSON.stringify({ version: 1, state: rec.state });
    if (!engineJson) return;
    const meta = metaFromEngine(engineJson);
    if (!meta) return;
    out.push({
      id: typeof rec.id === 'string' ? rec.id : `legacy-${now}-${i}`,
      createdAt: typeof rec.createdAt === 'number' ? rec.createdAt : now,
      updatedAt: typeof rec.updatedAt === 'number' ? rec.updatedAt : now,
      engine: engineJson,
      meta,
    });
  });
  return out;
}

export interface LoadedSaves {
  version: number;
  lastId: string | null;
  saves: SaveSlot[];
  migrated: boolean;
}

export function loadSaves(st: StorageLike | null = storage()): LoadedSaves {
  const env = readJson<Partial<SavesEnvelope>>(st, KEYS.saves);
  if (env && env.version === SAVES_VERSION && Array.isArray(env.saves)) {
    const saves = env.saves.filter((s): s is SaveSlot => Boolean(s && typeof s.id === 'string' && typeof s.engine === 'string' && s.meta));
    for (const s of saves) {
      if (s.engine && !metaFromEngine(s.engine)) s.meta = { ...s.meta, name: '?', alive: false };
    }
    return { version: SAVES_VERSION, lastId: env.lastId ?? null, saves, migrated: false };
  }
  const legacy = readJson<unknown>(st, KEYS.legacySaves);
  if (legacy) {
    const saves = migrateLegacy(legacy);
    const migrated: SavesEnvelope = { version: SAVES_VERSION, lastId: saves[0]?.id ?? null, saves };
    writeJson(st, KEYS.saves, migrated);
    if (st) st.removeItem(KEYS.legacySaves);
    return { version: SAVES_VERSION, lastId: migrated.lastId, saves, migrated: true };
  }
  return { version: SAVES_VERSION, lastId: null, saves: [], migrated: false };
}

export function writeSaves(data: { lastId: string | null; saves: SaveSlot[] }, st: StorageLike | null = storage()): void {
  writeJson(st, KEYS.saves, { version: SAVES_VERSION, lastId: data.lastId, saves: data.saves });
}

export function newSlotId(): string {
  return `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

// ------------------------------------------------------------------ metajuego

export function loadMeta(st: StorageLike | null = storage()): Meta {
  const raw = readJson<Partial<Meta>>(st, KEYS.meta);
  const base = emptyMeta();
  if (!raw || typeof raw !== 'object') return base;
  return {
    ...base,
    ...raw,
    ribbons: Array.isArray(raw.ribbons) ? raw.ribbons.filter((r): r is string => typeof r === 'string') : [],
    lives: typeof raw.lives === 'number' ? raw.lives : 0,
    totalAge: typeof raw.totalAge === 'number' ? raw.totalAge : 0,
    causes: raw.causes && typeof raw.causes === 'object' ? raw.causes : {},
    careers: raw.careers && typeof raw.careers === 'object' ? raw.careers : {},
    challenges: raw.challenges && typeof raw.challenges === 'object' ? raw.challenges : {},
    daily: raw.daily && typeof raw.daily === 'object' ? raw.daily : {},
  };
}

export function writeMeta(meta: Meta, st: StorageLike | null = storage()): void {
  writeJson(st, KEYS.meta, meta);
}

// ------------------------------------------------------------------ exportar / importar

export interface ExportBundle {
  app: 'vidasim';
  version: number;
  exportedAt: string;
  saves: SaveSlot[];
  meta: Meta;
  settings: Settings;
}

export function exportAll(st: StorageLike | null = storage()): string {
  const loaded = loadSaves(st);
  const bundle: ExportBundle = {
    app: 'vidasim',
    version: SAVES_VERSION,
    exportedAt: new Date().toISOString(),
    saves: loaded.saves,
    meta: loadMeta(st),
    settings: loadSettings(st),
  };
  return JSON.stringify(bundle, null, 2);
}

export interface ImportResult {
  ok: boolean;
  error?: string;
  saves?: number;
  migrated?: boolean;
}

/** Importa un archivo exportado (o un formato antiguo) y lo fusiona con lo existente. */
export function importAll(jsonText: string, st: StorageLike | null = storage()): ImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'json' };
  }
  if (Array.isArray(parsed)) {
    // formato v1: lista de partidas
    const incoming = migrateLegacy(parsed);
    if (incoming.length === 0) return { ok: false, error: 'empty' };
    const current = loadSaves(st);
    mergeSaves(current, incoming, st);
    return { ok: true, saves: incoming.length, migrated: true };
  }
  if (!parsed || typeof parsed !== 'object') return { ok: false, error: 'shape' };
  const b = parsed as Partial<ExportBundle>;
  if (b.app !== 'vidasim' || !Array.isArray(b.saves)) return { ok: false, error: 'shape' };
  const incoming = b.saves.filter((s): s is SaveSlot => Boolean(s && typeof s.id === 'string' && typeof s.engine === 'string' && s.meta && parseEngine(s.engine)));
  if (incoming.length === 0) return { ok: false, error: 'empty' };
  const current = loadSaves(st);
  mergeSaves(current, incoming, st);

  if (b.meta && typeof b.meta === 'object') {
    const cur = loadMeta(st);
    const inc = b.meta;
    const ribbons = new Set([...cur.ribbons, ...(Array.isArray(inc.ribbons) ? inc.ribbons : [])]);
    const challenges = { ...cur.challenges };
    for (const [k, v] of Object.entries(inc.challenges ?? {})) {
      const prev = challenges[k];
      if (!prev || (v && v.best > prev.best)) challenges[k] = { done: Boolean(prev?.done || v?.done), best: Math.max(prev?.best ?? 0, v?.best ?? 0) };
    }
    const daily = { ...cur.daily };
    for (const [day, runs] of Object.entries(inc.daily ?? {})) {
      if (Array.isArray(runs)) daily[day] = [...(daily[day] ?? []), ...runs].sort((a, z) => z.score - a.score).slice(0, 10);
    }
    writeMeta(
      {
        ...cur,
        ribbons: [...ribbons],
        lives: Math.max(cur.lives, inc.lives ?? 0),
        totalAge: Math.max(cur.totalAge, inc.totalAge ?? 0),
        causes: inc.causes ? { ...inc.causes, ...cur.causes } : cur.causes,
        careers: inc.careers ? { ...inc.careers, ...cur.careers } : cur.careers,
        challenges,
        daily,
      },
      st,
    );
  }
  if (b.settings && typeof b.settings === 'object') {
    // los ajustes del dispositivo actual no se pisan al importar
  }
  return { ok: true, saves: incoming.length };
}

function mergeSaves(current: LoadedSaves, incoming: SaveSlot[], st: StorageLike | null): void {
  const byId = new Map(current.saves.map((s) => [s.id, s]));
  for (const s of incoming) {
    const prev = byId.get(s.id);
    if (!prev || s.updatedAt >= prev.updatedAt) byId.set(s.id, { ...s, meta: s.meta ?? prev?.meta ?? metaFromEngine(s.engine) ?? undefined! });
  }
  const saves = [...byId.values()].sort((a, b) => b.updatedAt - a.updatedAt);
  writeSaves({ lastId: saves[0]?.id ?? null, saves }, st);
}
