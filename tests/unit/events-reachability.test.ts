import { describe, it, expect, beforeAll } from 'vitest';
import { initSim, loadEvents, runSimulationAsync, type RawEvent } from './helpers/sim';

const STAGE_AGES: Record<string, [number, number]> = {
  baby: [0, 2],
  child: [3, 5],
  school: [6, 11],
  teen: [12, 17],
  youth: [18, 24],
  adult: [25, 64],
  retired: [65, 120],
};

function ageFits(ev: RawEvent): boolean {
  const [lo, hi] = Array.isArray(ev.cond?.age) ? (ev.cond?.age as [number, number]) : [0, 120];
  return ev.stage.some((s) => {
    const [a, b] = STAGE_AGES[s] ?? [0, 120];
    return Math.max(a, lo) <= Math.min(b, hi);
  });
}

describe('alcanzabilidad de los eventos', () => {
  const events = loadEvents();

  beforeAll(async () => {
    await initSim();
  });

  it('la etapa y la edad de cada evento se solapan', () => {
    const bad = events.filter((e) => !ageFits(e)).map((e) => e.id);
    expect(bad, `etapa y edad incompatibles: ${bad.join(', ')}`).toEqual([]);
  });

  it('las condiciones numéricas tienen sentido (mínimos y máximos)', () => {
    const bad: string[] = [];
    for (const ev of events) {
      const c = ev.cond ?? {};
      for (const [min, max] of [
        ['happiness_min', 'happiness_max'],
        ['health_min', 'health_max'],
        ['intelligence_min', 'intelligence_max'],
        ['appearance_min', 'appearance_max'],
        ['reputation_min', 'reputation_max'],
        ['fame_min', 'fame_max'],
        ['money_min', 'money_max'],
        ['family_level_min', 'family_level_max'],
      ] as const) {
        const a = c[min];
        const b = c[max];
        if (typeof a === 'number' && typeof b === 'number' && a > b) bad.push(`${ev.id}: ${min} > ${max}`);
      }
      const flags = (c.flags as string[] | undefined) ?? [];
      const notFlags = (c.not_flags as string[] | undefined) ?? [];
      for (const f of flags) if (notFlags.includes(f)) bad.push(`${ev.id}: ${f} en flags y not_flags`);
      if (c.job_none === true && (c.job_any === true || c.career !== undefined || c.job_min_level !== undefined)) bad.push(`${ev.id}: job_none choca con exigir trabajo`);
      if (c.job_any === false && (c.career !== undefined || c.job_min_level !== undefined)) bad.push(`${ev.id}: job_any=false choca con exigir trabajo`);
      if (c.has_children === false && typeof c.children_min === 'number' && c.children_min > 0) bad.push(`${ev.id}: has_children=false choca con children_min`);
      if (c.married === true && c.has_partner === false) bad.push(`${ev.id}: married=true choca con has_partner=false`);
    }
    expect(bad, bad.join(' | ')).toEqual([]);
  });

  it('las profesiones que piden los eventos existen en el motor', async () => {
    const stats = await runSimulationAsync(60, 'careers', () => ({}), 'activa', events, { collectRibbons: false });
    expect(stats.lives.length).toBe(60);
    // lista de profesiones válidas = las que aparecen en la vista del motor
    const valid = new Set<string>([
      'office_clerk', 'waiter', 'courier', 'driver', 'farmer', 'hairdresser', 'chef', 'police', 'firefighter',
      'nurse', 'teacher', 'accountant', 'journalist', 'designer', 'software_dev', 'lawyer', 'architect',
      'engineer', 'scientist', 'doctor', 'vet', 'pilot', 'soldier', 'politician', 'entrepreneur', 'athlete',
      'musician', 'actor', 'influencer', 'writer',
    ]);
    const bad: string[] = [];
    for (const ev of events) {
      const careers = (ev.cond?.career as string[] | undefined) ?? [];
      for (const c of careers) if (!valid.has(c)) bad.push(`${ev.id}: ${c}`);
    }
    expect(bad, bad.join(', ')).toEqual([]);
  }, 60_000);

  it('todos los eventos se disparan al menos una vez en una simulación amplia', async () => {
    // 300 vidas al azar; 200 con retos activos; 300 que prefieren las opciones con operaciones
    // (casarse, tener hijos, divorciarse, rehabilitarse) para que el contenido familiar salga.
    const challenges = ['poor_to_president', 'centenarian', 'famous_25', 'selfmade', 'phd', 'survivor'];
    const a = await runSimulationAsync(300, 'reach-a', () => ({}), 'activa', events, { collectRibbons: false });
    const b = await runSimulationAsync(200, 'reach-b', (i) => ({ challenge: challenges[i % challenges.length], family_level: i % 5 }), 'activa', events, { collectRibbons: false });
    const c = await runSimulationAsync(240, 'reach-c', () => ({}), 'activa', events, { collectRibbons: false, preferOps: true, applyBeca: true });
    // Estudiante que no estudia tanto: pierde la beca y tiene que devolverla.
    const d = await runSimulationAsync(60, 'reach-d', () => ({}), 'activa', events, { collectRibbons: false, preferOps: true, applyBeca: true, lazyStudy: true });
    const seen = new Map<string, number>();
    for (const [id, n] of a.firedCount) seen.set(id, (seen.get(id) ?? 0) + n);
    for (const [id, n] of b.firedCount) seen.set(id, (seen.get(id) ?? 0) + n);
    for (const [id, n] of c.firedCount) seen.set(id, (seen.get(id) ?? 0) + n);
    for (const [id, n] of d.firedCount) seen.set(id, (seen.get(id) ?? 0) + n);
    const missing = events.filter((e) => !seen.has(e.id)).map((e) => e.id);
    expect(missing, `eventos que no salen en 800 vidas: ${missing.join(', ')}`).toEqual([]);
  }, 300_000);
});
