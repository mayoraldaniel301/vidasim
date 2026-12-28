import { describe, it, expect, beforeAll } from 'vitest';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { initSim, loadPacks, loadEvents, runSimulation, ROOT, MIN_DECISIONS_NOW } from './helpers/sim';
import { RIBBONS } from '../../src/ribbons';

/** Informe que se guarda en docs/CONTENIDO.md tras cada tanda. */
function report(): string {
  const packs = loadPacks();
  const events = loadEvents();
  const sim = runSimulation(500, 'media', () => ({}), 'activa', events);
  const rarity = { common: 0, rare: 0, epic: 0 } as Record<string, number>;
  const stages = new Map<string, number>();
  const tags = new Map<string, number>();
  for (const e of events) {
    rarity[e.rarity] = (rarity[e.rarity] ?? 0) + 1;
    for (const s of e.stage) stages.set(s, (stages.get(s) ?? 0) + 1);
    for (const t of e.tags) tags.set(t, (tags.get(t) ?? 0) + 1);
  }
  const seenRibbons = new Set<string>();
  for (const l of sim.lives) for (const r of l.ribbons) seenRibbons.add(r);
  const missingRibbons = RIBBONS.map((r) => r.id).filter((id) => !seenRibbons.has(id));
  const lines: string[] = [];
  lines.push('# Contenido y simulación de vidasim');
  lines.push('');
  lines.push('Generado por `npx vitest run tests/unit/simulation.test.ts` el 28 de diciembre de 2026.');
  lines.push('La prueba escribe este archivo a partir de una simulación de 500 vidas con la política «activa»');
  lines.push('(estudia cuando puede, hace dos actividades al año si puede, habla con alguien y busca trabajo de su titulación).');
  lines.push('Las decisiones de evento se eligen al azar con la semilla de cada vida.');
  lines.push('');
  lines.push('## Eventos');
  lines.push('');
  lines.push(`- Total: **${events.length}** en ${packs.length} paquetes.`);
  lines.push(`- Rareza: común ${rarity.common}, rara ${rarity.rare}, épica ${rarity.epic}.`);
  lines.push(`- Por etapa: ${[...stages.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}.`);
  lines.push('');
  lines.push('| Paquete | Archivo | Eventos |');
  lines.push('| --- | --- | ---: |');
  for (const p of packs) lines.push(`| ${p.data.pack} | \`${p.file}\` | ${p.data.events.length} |`);
  lines.push('');
  lines.push('## Simulación de 500 vidas');
  lines.push('');
  lines.push(`- Decisiones por vida (media): **${sim.meanDecisions.toFixed(1)}**.`);
  lines.push(`- Decisiones por vida equivalente a 70 años: **${sim.meanDecisionsPer70.toFixed(1)}** (objetivo: al menos 25).`);
  lines.push(`- Decisiones en las vidas que llegan a 70 años o más (${sim.lives.filter((l) => l.age >= 70).length} vidas): **${sim.meanDecisionsAt70.toFixed(1)}**.`);
  lines.push(`- Edad media de muerte: ${(sim.lives.reduce((a, l) => a + l.age, 0) / sim.lives.length).toFixed(1)} años.`);
  lines.push(`- Eventos distintos que salen: **${sim.uniqueEvents}** de ${events.length}.`);
  lines.push(`- Logros distintos desbloqueados: **${seenRibbons.size}** de ${RIBBONS.length}; media de ${sim.meanRibbons.toFixed(1)} logros por vida.`);
  lines.push('');
  lines.push('Logros que no salen en estas 500 vidas (pueden requerir un reto, una decisión concreta o más suerte):');
  lines.push('');
  lines.push(missingRibbons.length ? missingRibbons.map((id) => `- \`${id}\``).join('\n') : '- Ninguno.');
  lines.push('');
  return lines.join('\n');
}

describe('simulación de 500 vidas', () => {
  beforeAll(async () => {
    await initSim();
  });

  it(`una vida media tiene al menos ${MIN_DECISIONS_NOW} decisiones por 70 años en esta tanda y se desbloquean logros`, () => {
    const md = report();
    writeFileSync(join(ROOT, 'docs/CONTENIDO.md'), md);
    const events = loadEvents();
    const sim = runSimulation(500, 'media', () => ({}), 'activa', events);
    expect(sim.meanDecisionsPer70).toBeGreaterThanOrEqual(MIN_DECISIONS_NOW);
    expect(sim.uniqueRibbons).toBeGreaterThan(0);
  }, 180_000);
});
