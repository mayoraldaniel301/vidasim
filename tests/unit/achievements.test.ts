import { describe, it, expect, beforeAll } from 'vitest';
import { initSim, loadEvents, runSimulationAsync, type SimSummary, type Policy } from './helpers/sim';
import { RIBBONS } from '../../src/ribbons';

function seen(sims: SimSummary[]): Set<string> {
  const all = new Set<string>();
  for (const s of sims) for (const l of s.lives) for (const r of l.ribbons) all.add(r);
  return all;
}

function missing(set: Set<string>): string[] {
  return RIBBONS.map((r) => r.id).filter((id) => !set.has(id));
}

describe('logros alcanzables', () => {
  const events = loadEvents();

  beforeAll(async () => {
    await initSim();
  });

  it('una política que gasta, estudia doctorado, trabaja sin título y elige operaciones desbloquea casi todos los logros', async () => {
    const challenges = ['poor_to_president', 'centenarian', 'famous_25', 'selfmade', 'phd', 'survivor'];
    const policy: Policy = 'activa';
    const num = (v: unknown) => (typeof v === 'number' ? v : 0);
    const sims: SimSummary[] = [
      await runSimulationAsync(80, 'log-a', () => ({}), policy, events, { preferOps: true, spend: true }),
      await runSimulationAsync(30, 'log-b', () => ({}), policy, events, { nonGradJob: true, spend: true }),
      await runSimulationAsync(35, 'log-c', () => ({}), policy, events, { allowDoctorate: true, spend: true }),
      // Un lote corto por cada oficio de ciclo: bombero, cocinero y policía.
      await runSimulationAsync(18, 'log-e1', () => ({}), policy, events, { allowVocational: true, career: 'firefighter', spend: true }),
      await runSimulationAsync(18, 'log-e2', () => ({}), policy, events, { allowVocational: true, career: 'chef', spend: true }),
      await runSimulationAsync(18, 'log-e3', () => ({}), policy, events, { allowVocational: true, career: 'police', spend: true }),
      await runSimulationAsync(30, 'log-d', (i) => ({ challenge: challenges[i % challenges.length] }), policy, events, { preferOps: true, spend: true }),
      await runSimulationAsync(12, 'log-f', () => ({ challenge: 'poor_to_president' }), policy, events, { spend: true, career: 'politician' }),
      await runSimulationAsync(12, 'log-g', () => ({ challenge: 'phd' }), policy, events, { allowDoctorate: true, spend: true }),
      // Busca fama y apariencia: desbloquea superstar, famous_25 e icon.
      await runSimulationAsync(45, 'log-h', (i) => ({ challenge: i % 2 === 0 ? 'famous_25' : 'centenarian' }), policy, events, { spend: true, score: (_id, fx) => num(fx.fame) + num(fx.happiness) * 0.01 }),
      await runSimulationAsync(35, 'log-i', () => ({}), policy, events, { spend: true, score: (_id, fx) => num(fx.appearance) + num(fx.fame) * 0.2 }),
      // Busca llegar a 80 vivo con el reto superviviente y salud alta.
      await runSimulationAsync(15, 'log-j', () => ({ challenge: 'survivor' }), policy, events, { preferOps: true, score: (_id, fx) => num(fx.health) }),
      // Pide la beca MEC cada curso: becario, racha y denegada por décimas.
      await runSimulationAsync(30, 'log-k', (i) => ({ family_level: [0, 1, 2][i % 3] }), policy, events, { applyBeca: true, preferOps: true }),
      // Estudiante que suspende: pierde la beca y acaba devolviéndola.
      await runSimulationAsync(30, 'log-l', (i) => ({ family_level: [0, 1, 2][i % 3] }), policy, events, { applyBeca: true, preferOps: true, lazyStudy: true }),
    ];
    const set = seen(sims);
    const miss = missing(set);
    console.log(`LOGROS: ${set.size} de ${RIBBONS.length}. Faltan: ${miss.join(', ') || 'ninguno'}`);
    expect(set.size).toBeGreaterThanOrEqual(60);
  }, 300_000);

  it('el legado llega a la segunda y a la tercera generación', async () => {
    const sims = [await runSimulationAsync(24, 'log-leg', () => ({}), 'activa', events, { preferOps: true, legacy: 2 })];
    const set = seen(sims);
    console.log(`LEGADO: ${missing(set).filter((id) => ['legacy', 'dynasty'].includes(id)).join(', ') || 'legacy y dynasty desbloqueados'}`);
    expect(set.has('legacy')).toBe(true);
    expect(set.has('dynasty')).toBe(true);
  }, 180_000);
});
