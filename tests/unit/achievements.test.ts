import { describe, it, expect, beforeAll } from 'vitest';
import { initSim, loadEvents, runSimulation, type SimSummary, type Policy } from './helpers/sim';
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

  it('una política que gasta, estudia doctorado, trabaja sin título y elige operaciones desbloquea casi todos los logros', () => {
    const challenges = ['poor_to_president', 'centenarian', 'famous_25', 'selfmade', 'phd', 'survivor'];
    const policy: Policy = 'activa';
    const num = (v: unknown) => (typeof v === 'number' ? v : 0);
    const sims: SimSummary[] = [
      runSimulation(80, 'log-a', () => ({}), policy, events, { preferOps: true, spend: true }),
      runSimulation(30, 'log-b', () => ({}), policy, events, { nonGradJob: true, spend: true }),
      runSimulation(35, 'log-c', () => ({}), policy, events, { allowDoctorate: true, spend: true }),
      // Un lote corto por cada oficio de ciclo: bombero, cocinero y policía.
      runSimulation(18, 'log-e1', () => ({}), policy, events, { allowVocational: true, career: 'firefighter', spend: true }),
      runSimulation(18, 'log-e2', () => ({}), policy, events, { allowVocational: true, career: 'chef', spend: true }),
      runSimulation(18, 'log-e3', () => ({}), policy, events, { allowVocational: true, career: 'police', spend: true }),
      runSimulation(30, 'log-d', (i) => ({ challenge: challenges[i % challenges.length] }), policy, events, { preferOps: true, spend: true }),
      runSimulation(12, 'log-f', () => ({ challenge: 'poor_to_president' }), policy, events, { spend: true, career: 'politician' }),
      runSimulation(12, 'log-g', () => ({ challenge: 'phd' }), policy, events, { allowDoctorate: true, spend: true }),
      // Busca fama y apariencia: desbloquea superstar, famous_25 e icon.
      runSimulation(45, 'log-h', (i) => ({ challenge: i % 2 === 0 ? 'famous_25' : 'centenarian' }), policy, events, { spend: true, score: (_id, fx) => num(fx.fame) + num(fx.happiness) * 0.01 }),
      runSimulation(35, 'log-i', () => ({}), policy, events, { spend: true, score: (_id, fx) => num(fx.appearance) + num(fx.fame) * 0.2 }),
      // Busca llegar a 80 vivo con el reto superviviente y salud alta.
      runSimulation(15, 'log-j', () => ({ challenge: 'survivor' }), policy, events, { preferOps: true, score: (_id, fx) => num(fx.health) }),
    ];
    const set = seen(sims);
    const miss = missing(set);
    console.log(`LOGROS: ${set.size} de ${RIBBONS.length}. Faltan: ${miss.join(', ') || 'ninguno'}`);
    expect(set.size).toBeGreaterThanOrEqual(60);
  }, 300_000);

  it('el legado llega a la segunda y a la tercera generación', () => {
    const sims = [runSimulation(12, 'log-leg', () => ({}), 'activa', events, { preferOps: true, legacy: 2 })];
    const set = seen(sims);
    console.log(`LEGADO: ${missing(set).filter((id) => ['legacy', 'dynasty'].includes(id)).join(', ') || 'legacy y dynasty desbloqueados'}`);
    expect(set.has('legacy')).toBe(true);
    expect(set.has('dynasty')).toBe(true);
  }, 180_000);
});
