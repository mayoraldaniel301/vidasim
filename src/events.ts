// Catálogo de eventos: se cargan los paquetes JSON de content/events.
export interface L10n {
  es: string;
  en: string;
}

export interface EventOption {
  label: L10n;
  fx: Record<string, unknown>;
}

export interface EventDef {
  id: string;
  stage: string[];
  tags: string[];
  rarity: 'common' | 'rare' | 'epic' | string;
  once: boolean;
  cooldown?: number;
  weight?: number;
  target?: string;
  cond?: Record<string, unknown>;
  title: L10n;
  text: L10n;
  options: EventOption[];
}

interface Pack {
  schema: number;
  pack: string;
  events: EventDef[];
}

const modules = import.meta.glob<{ default: Pack }>('../content/events/pack*.json', { eager: true });

export const EVENTS: EventDef[] = [];
export const EVENT_MAP: Map<string, EventDef> = new Map();
export const PACKS: string[] = [];

for (const key of Object.keys(modules).sort()) {
  const pack = modules[key].default;
  if (!pack || !Array.isArray(pack.events)) continue;
  PACKS.push(pack.pack);
  for (const ev of pack.events) {
    if (EVENT_MAP.has(ev.id)) continue;
    EVENTS.push(ev);
    EVENT_MAP.set(ev.id, ev);
  }
}

export function getEvent(id: string | null | undefined): EventDef | undefined {
  return id ? EVENT_MAP.get(id) : undefined;
}

/** Texto localizado de un evento con sustitución de {name}. */
export function localized(value: L10n | undefined, lang: 'es' | 'en', targetName?: string | null): string {
  if (!value) return '';
  let out = value[lang] || value.es || '';
  if (targetName) out = out.replace(/\{name\}/g, targetName);
  return out;
}

export function rarityWeight(ev: EventDef): number {
  return ev.rarity === 'epic' ? 5 : ev.rarity === 'rare' ? 24 : 100;
}
