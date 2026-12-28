import { describe, it, expect, beforeAll } from 'vitest';
import init, { Engine } from '../../src/wasm/vidasim_engine.js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { initSim, loadEvents, runSimulationAsync, ROOT, type LifeResult } from './helpers/sim';

interface Status {
  alive: boolean;
  age: number;
  can_tick: boolean;
  pending: { event_id: string }[];
  interview: unknown;
}

interface BecaView {
  activa: boolean;
  tipo: string;
  cuantia: number;
  motivo: string;
  anos: number;
  racha: number;
  devolver: number;
  por_decimas: boolean;
  nota_media: number;
  puede_solicitar: boolean;
  puede_reclamar: boolean;
}

function view(e: Engine) {
  return JSON.parse(e.view()) as {
    age: number;
    stats: { intelligence: number };
    money: number;
    alive: boolean;
    net_worth: number;
    education: { level: number; student_debt: number; beca: BecaView; enroll: unknown };
    assets: { debt: number };
  };
}

/** Avanza un año resolviendo los eventos pendientes con la primera opción. */
function tickOnce(e: Engine) {
  const res = JSON.parse(e.tick()) as { ok: boolean; error?: string };
  if (!res.ok) throw new Error(res.error ?? 'tick falló');
  for (let i = 0; i < 20; i++) {
    const st = JSON.parse(e.status()) as Status;
    if (!st.alive || st.pending.length === 0) break;
    const r = JSON.parse(e.choose(0)) as { ok: boolean; error?: string };
    if (!r.ok) throw new Error(r.error ?? 'choose falló');
  }
}

/** Lleva una vida hasta los 18 años y la matricula en un grado. */
function studentUpTo18(seed: string) {
  let e = new Engine(seed, JSON.stringify({ country: "ES", family_level: 0, sex: "f", name: "Beca" }));
  let guard = 0;
  while (view(e).age < 18 && guard < 30) {
    guard += 1;
    tickOnce(e);
  }
  const st = JSON.parse(e.save()) as { state: Record<string, unknown> };
  if (st.state.jail_years && (st.state.jail_years as number) > 0) {
    st.state.jail_years = 0;
    e = Engine.load(JSON.stringify(st));
  }
  const v = view(e);
  if (v.education.level < 2) throw new Error('sin secundaria');
  // "arts" pide inteligencia 40; así casi cualquier semilla puede matricularse.
  const en = JSON.parse(e.enroll('arts')) as { ok: boolean; error?: string };
  if (!en.ok) throw new Error(en.error ?? 'matrícula falló');
  return e;
}

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

describe('beca MEC: mecánica del motor', () => {
  const events = loadEvents();

  beforeAll(async () => {
    await initSim().catch(async () => {
      const bytes = readFileSync(join(ROOT, 'src/wasm/vidasim_engine_bg.wasm'));
      await init({ module_or_path: bytes });
    });
  });

  it('una vida pide la beca, la cobra y la ventana se cierra hasta el curso siguiente', () => {
    let granted: Engine | null = null;
    for (let i = 0; i < 40 && !granted; i++) {
      const e = studentUpTo18(`beca-ts-${i}`);
      const r = JSON.parse(e.apply_scholarship()) as { ok: boolean; error?: string };
      expect(r.ok, `aplicar: ${r.error ?? ''}`).toBe(true);
      const b = view(e).education.beca;
      if (b.activa && view(e).stats.intelligence >= 55) granted = e;
      else {
        // Denegada: la ventana queda cerrada y se puede reclamar como mucho una vez.
        const again = JSON.parse(e.apply_scholarship()) as { ok: boolean };
        expect(again.ok, 'no se puede pedir dos veces el mismo curso').toBe(false);
      }
    }
    expect(granted, 'con renta baja y notas normales debe concederse en alguna semilla').not.toBeNull();
    const e = granted!;
    const before = view(e);
    expect(before.education.beca.tipo).toBe('grado');
    expect(before.education.beca.cuantia).toBeGreaterThan(0);
    expect(before.education.beca.motivo).toBe('concedida');
    expect(before.education.beca.puede_solicitar).toBe(false);

    // Un curso después: cobra la beca, no suma deuda de matrícula y la racha empieza.
    tickOnce(e);
    const after = view(e);
    expect(after.education.student_debt).toBe(before.education.student_debt);
    const delta = after.money - before.money;
    expect(delta).toBeGreaterThanOrEqual(before.education.beca.cuantia - 300);
    expect(after.education.beca.anos).toBeGreaterThanOrEqual(1);
    expect(after.education.beca.racha).toBeGreaterThanOrEqual(1);
  }, 60_000);

  it('la denegación por nota y por renta se registran, y la reclamación es posible una vez', () => {
    const e = studentUpTo18('beca-ts-reclamo');
    // Fuerza una nota por debajo del umbral de grado (60) a pocas décimas con la familia pobre.
    const raw = JSON.parse(e.save()) as { version: number; state: Record<string, unknown> };
    raw.state.nota_media = 57;
    raw.state.family_level = 0;
    const low = Engine.load(JSON.stringify(raw));
    const r = JSON.parse(low.apply_scholarship()) as { ok: boolean };
    expect(r.ok).toBe(true);
    const b = view(low).education.beca;
    expect(b.activa).toBe(false);
    expect(b.motivo).toBe('nota');
    expect(b.por_decimas).toBe(true);
    expect(b.puede_reclamar).toBe(true);
    // Reclamar una vez: el resultado es aleatorio, pero la segunda ya no se admite.
    const a1 = JSON.parse(low.appeal_scholarship()) as { ok: boolean };
    expect(a1.ok).toBe(true);
    const a2 = JSON.parse(low.appeal_scholarship()) as { ok: boolean };
    expect(a2.ok).toBe(false);

    // Renta alta: denegada por renta.
    const hi = Engine.load(JSON.stringify({ version: raw.version, state: { ...raw.state, nota_media: 80, family_level: 4 } }));
    const rh = JSON.parse(hi.apply_scholarship()) as { ok: boolean };
    expect(rh.ok).toBe(true);
    expect(view(hi).education.beca.motivo).toBe('renta');
  }, 60_000);

  it('suspender demasiado quita la beca y genera una devolución', () => {
    let granted: Engine | null = null;
    for (let i = 0; i < 40 && !granted; i++) {
      const e = studentUpTo18(`beca-ts-perdida-${i}`);
      const r = JSON.parse(e.apply_scholarship()) as { ok: boolean };
      if (r.ok && view(e).education.beca.activa && view(e).stats.intelligence >= 55) granted = e;
    }
    expect(granted).not.toBeNull();
    const e = granted!;
    const cuantia = view(e).education.beca.cuantia;
    // Fuerza un curso desastroso antes de avanzar el año.
    const raw = JSON.parse(e.save()) as { state: Record<string, unknown> };
    raw.state.intelligence = 5;
    raw.state.grade = 20;
    raw.state.money = 500_000;
    const bad = Engine.load(JSON.stringify(raw));
    tickOnce(bad);
    const v = view(bad);
    expect(v.education.beca.activa).toBe(false);
    expect(v.education.beca.motivo).toBe('perdida_notas');
    expect(v.education.beca.devolver).toBe(Math.round(cuantia * 0.5));
    // Devolverla de una vez.
    const beforeMoney = v.money;
    const pay = JSON.parse(bad.repay_scholarship()) as { ok: boolean };
    expect(pay.ok).toBe(true);
    const after = view(bad);
    expect(after.education.beca.devolver).toBe(0);
    expect(beforeMoney - after.money).toBeGreaterThanOrEqual(Math.round(cuantia * 0.5));
    expect((JSON.parse(bad.save()) as { state: { flags: string[] } }).state.flags).toContain('beca_devuelta');
  }, 60_000);

  it('800 vidas: salen todos los eventos de la beca y el equilibrio se mantiene', async () => {
    const baseRuns: LifeResult[] = [];
    const becaRuns: LifeResult[] = [];
    const fired = new Set<string>();
    // 400 vidas sin política de beca (semillas beca-base), 300 que la piden y estudian
    // (beca-con) y 100 que la piden pero no estudian lo bastante (beca-lazy).
    const a = await runSimulationAsync(400, 'beca-base', () => ({}), 'activa', events, { collectRibbons: false, spend: true });
    const b = await runSimulationAsync(
      300,
      'beca-con',
      (i) => ({ family_level: i % 5 }),
      'activa',
      events,
      { collectRibbons: false, spend: true, applyBeca: true },
    );
    const c = await runSimulationAsync(
      100,
      'beca-lazy',
      (i) => ({ family_level: i % 3 }),
      'activa',
      events,
      { collectRibbons: false, spend: true, applyBeca: true, lazyStudy: true },
    );
    baseRuns.push(...a.lives);
    becaRuns.push(...b.lives, ...c.lives);
    for (const l of [...a.lives, ...b.lives, ...c.lives]) for (const id of l.fired) fired.add(id);
    const becaEvents = events.filter((e) => e.id.startsWith('p7_')).map((e) => e.id);
    const missing = becaEvents.filter((id) => !fired.has(id));
    expect(missing, `eventos de beca que no salen en 800 vidas: ${missing.join(', ')}`).toEqual([]);

    const stats = (lives: LifeResult[]) => ({
      medianNetWorth: median(lives.map((l) => l.netWorth)),
      meanNetWorth: mean(lives.map((l) => l.netWorth)),
      medianDebt: median(lives.map((l) => l.debt)),
      meanDebt: mean(lives.map((l) => l.debt)),
      maxDebt: Math.max(...lives.map((l) => l.debt)),
      meanAge: mean(lives.map((l) => l.age)),
    });
    const s0 = stats(baseRuns);
    const s1 = stats(becaRuns);
    console.log(
      `BECA 800 vidas -> sin beca: patrimonio mediano ${Math.round(s0.medianNetWorth)}, deuda media ${Math.round(s0.meanDebt)}, deuda máxima ${Math.round(s0.maxDebt)}, edad media ${s0.meanAge.toFixed(1)}; ` +
        `con beca: patrimonio mediano ${Math.round(s1.medianNetWorth)}, deuda media ${Math.round(s1.meanDebt)}, deuda máxima ${Math.round(s1.maxDebt)}, edad media ${s1.meanAge.toFixed(1)}; eventos p7: ${becaEvents.length - missing.length}/${becaEvents.length}`,
    );
    // La beca no debe disparar la edad de muerte ni la deuda.
    expect(Math.abs(s1.meanAge - s0.meanAge)).toBeLessThanOrEqual(1.5);
    expect(s1.meanDebt).toBeLessThanOrEqual(s0.meanDebt + 500);
    expect(s1.maxDebt).toBeLessThanOrEqual(s0.maxDebt * 1.15);
    expect(s1.medianDebt).toBeLessThanOrEqual(Math.max(1000, s0.medianDebt + 1500));
    // El patrimonio mediano no debe cambiar de forma absurda (la beca da algo de dinero extra).
    expect(s1.medianNetWorth).toBeGreaterThanOrEqual(s0.medianNetWorth * 0.75);
    expect(s1.medianNetWorth).toBeLessThanOrEqual(s0.medianNetWorth * 1.5 + 20_000);
  }, 300_000);
});
