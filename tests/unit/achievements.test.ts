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
    const sims: SimSummary[] = [
      runSimulation(70, 'log-a', () => ({}), policy, events, { preferOps: true, spend: true }),
      runSimulation(45, 'log-b', () => ({}), policy, events, { nonGradJob: true, spend: true }),
      runSimulation(50, 'log-c', () => ({}), policy, events, { allowDoctorate: true, spend: true }),
      runSimulation(50, 'log-e', () => ({}), policy, events, { allowVocational: true, spend: true }),
      runSimulation(40, 'log-d', (i) => ({ challenge: challenges[i % challenges.length] }), policy, events, { preferOps: true, spend: true }),
      runSimulation(14, 'log-f', () => ({ challenge: 'poor_to_president' }), policy, events, { spend: true, career: 'politician' }),
      runSimulation(14, 'log-g', () => ({ challenge: 'phd' }), policy, events, { allowDoctorate: true, spend: true }),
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
