import { describe, it, expect } from 'vitest';
import { loadPacks, loadEvents, MIN_EVENTS_NOW } from './helpers/sim';

// @ts-expect-error módulo JS del script sin tipos
import { validatePack } from '../../scripts/validate-events.mjs';

describe('esquema de los paquetes de eventos', () => {
  const packs = loadPacks();
  const events = loadEvents();

  it('hay al menos un paquete y cada archivo pasa el validador oficial', () => {
    expect(packs.length).toBeGreaterThan(0);
    for (const { file, data } of packs) {
      const { errors, ids } = validatePack(data, file) as { errors: string[]; ids: string[] };
      expect(errors, `${file}: ${errors.join(' | ')}`).toEqual([]);
      expect(ids.length).toBe(data.events.length);
    }
  });

  it(`hay al menos ${MIN_EVENTS_NOW} eventos`, () => {
    expect(events.length).toBeGreaterThanOrEqual(MIN_EVENTS_NOW);
  });

  it('los ids no se repiten entre paquetes', () => {
    const seen = new Map<string, string>();
    for (const { file, data } of packs) {
      for (const ev of data.events) {
        const prev = seen.get(ev.id);
        expect(prev, `id duplicado ${ev.id} en ${file} y ${prev}`).toBeUndefined();
        seen.set(ev.id, file);
      }
    }
  });

  it('todos los textos están en español e inglés y no se copian entre idiomas', () => {
    for (const ev of events) {
      for (const [where, value] of [
        ['title', ev.title],
        ['text', ev.text],
        ...ev.options.map((o, i) => [`options[${i}].label`, o.label] as const),
      ] as const) {
        expect(value.es.trim().length, `${ev.id}.${where}.es`).toBeGreaterThan(0);
        expect(value.en.trim().length, `${ev.id}.${where}.en`).toBeGreaterThan(0);
        expect(value.es, `${ev.id}.${where}: es y en son iguales`).not.toBe(value.en);
      }
    }
  });

  it('cada evento tiene de 2 a 4 opciones con consecuencias distintas', () => {
    for (const ev of events) {
      expect(ev.options.length, ev.id).toBeGreaterThanOrEqual(2);
      expect(ev.options.length, ev.id).toBeLessThanOrEqual(4);
      const labels = ev.options.map((o) => o.label.es);
      expect(new Set(labels).size, `${ev.id}: etiquetas repetidas`).toBe(labels.length);
      const shapes = ev.options.map((o) => JSON.stringify(o.fx));
      expect(new Set(shapes).size, `${ev.id}: todas las opciones tienen el mismo efecto`).toBeGreaterThan(1);
    }
  });

  it('hay rareza común, rara y épica, opciones en cadena y efectos a largo plazo', () => {
    const rarities = new Set(events.map((e) => e.rarity));
    expect(rarities).toEqual(new Set(['common', 'rare', 'epic']));
    const chained = events.filter((e) => e.options.some((o) => Array.isArray(o.fx.chain) && (o.fx.chain as unknown[]).length > 0));
    expect(chained.length, 'eventos con cadena').toBeGreaterThanOrEqual(4);
    const flagged = events.filter((e) => e.options.some((o) => Array.isArray(o.fx.flags) && (o.fx.flags as unknown[]).length > 0));
    expect(flagged.length, 'eventos que dejan marca para el futuro').toBeGreaterThanOrEqual(8);
    const conditional = events.filter((e) => {
      const c = e.cond ?? {};
      return Object.keys(c).some((k) => !['age', 'chance'].includes(k));
    });
    expect(conditional.length, 'eventos con condiciones además de la edad').toBeGreaterThanOrEqual(Math.floor(events.length * 0.15));
  });
});
