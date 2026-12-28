// Arnés común de pruebas: carga los paquetes de eventos, arranca el motor WASM
// en Node y juega vidas completas con políticas deterministas.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import init, { Engine, set_events } from '../../../src/wasm/vidasim_engine.js';
import { evaluateRibbons } from '../../../src/ribbons';
import type { View, NewGameOptions } from '../../../src/engine';

export const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
export const EVENTS_DIR = join(ROOT, 'content/events');

/** Objetivo mínimo de eventos de la tanda actual. Se sube al cerrar cada tanda. */
export const MIN_EVENTS_NOW = 423;
/** Decisiones mínimas por 70 años que exige la tanda actual. Sube hasta 25 al completar todas las etapas. */
export const MIN_DECISIONS_NOW = 25;

export const BEST_ANSWERS: Record<number, number> = { 0: 0, 1: 1, 2: 1, 3: 0, 4: 2 };

export interface RawOption {
  label: { es: string; en: string };
  fx: Record<string, unknown>;
}
export interface RawEvent {
  id: string;
  stage: string[];
  tags: string[];
  rarity: string;
  once: boolean;
  cooldown?: number;
  weight?: number;
  target?: string;
  cond?: Record<string, unknown>;
  title: { es: string; en: string };
  text: { es: string; en: string };
  options: RawOption[];
}
export interface RawPack {
  schema: number;
  pack: string;
  events: RawEvent[];
}

export function loadPacks(): { file: string; data: RawPack }[] {
  const files = readdirSync(EVENTS_DIR)
    .filter((f) => /^pack\d+_.*\.json$/.test(f))
    .sort();
  return files.map((file) => ({ file, data: JSON.parse(readFileSync(join(EVENTS_DIR, file), 'utf8')) as RawPack }));
}

export function loadEvents(): RawEvent[] {
  return loadPacks().flatMap((p) => p.data.events);
}

let ready: Promise<number> | null = null;

/** Inicializa el WASM una sola vez por proceso de pruebas. */
export function initSim(): Promise<number> {
  if (!ready) {
    ready = (async () => {
      const bytes = readFileSync(join(ROOT, 'src/wasm/vidasim_engine_bg.wasm'));
      await init({ module_or_path: bytes });
      return set_events(JSON.stringify(loadEvents()));
    })();
  }
  return ready;
}

/** Generador SplitMix64 en TS, con la misma idea que el del motor. */
export function makeRng(label: string): () => number {
  const mask = (1n << 64n) - 1n;
  let h = 0xcbf29ce484222325n;
  for (const b of new TextEncoder().encode(label)) {
    h ^= BigInt(b);
    h = (h * 0x100000001b3n) & mask;
  }
  let state = h ^ 0x9e3779b97f4a7c15n;
  return () => {
    state = (state + 0x9e3779b97f4a7c15n) & mask;
    let z = state;
    z = ((z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n) & mask;
    z = ((z ^ (z >> 27n)) * 0x94d049bb133111ebn) & mask;
    z ^= z >> 31n;
    return Number(z >> 11n) / 2 ** 53;
  };
}

export type Policy = 'pasiva' | 'activa';

export interface LifeResult {
  seed: string;
  age: number;
  decisions: number;
  fired: string[];
  ribbons: string[];
  netWorth: number;
  /** Deuda ordinaria más deuda de estudios al morir. */
  debt: number;
  career: string | null;
  cause: string | null;
}

export interface PlayOpts {
  collectRibbons?: boolean;
  /** Elige primero las opciones que tienen operaciones (casarse, tener hijos, divorciarse, rehab, etc.). */
  preferOps?: boolean;
  /** Compra casa, coche y negocio e invierte una parte del dinero cuando puede. */
  spend?: boolean;
  /** Permite matricularse en el doctorado (la política normal no lo intenta). */
  allowDoctorate?: boolean;
  /** Busca trabajo también sin titulación universitaria (policía, bombero, cocinero…). */
  nonGradJob?: boolean;
  /** Deja estudiar también los ciclos de nivel 3 (cocina, policía, bomberos, estética). */
  allowVocational?: boolean;
  /** Al morir, continúa con un hijo vivo esta cantidad de veces (legado). */
  legacy?: number;
  /** Busca primero esta profesión si es accesible con los estudios que tiene. */
  career?: string;
  /** Puntúa cada opción de un evento y elige la de mayor puntuación (si es mayor que 0). */
  score?: (eventId: string, fx: Record<string, unknown>) => number;
  /** Pide la beca MEC cuando la ventana está abierta y reclama si se la deniegan. */
  applyBeca?: boolean;
  /** No hace la actividad de estudiar: sirve para simular un estudiante que suspende. */
  lazyStudy?: boolean;
}

interface Phase {
  alive: boolean;
  age: number;
  can_tick: boolean;
  pending: { event_id: string; target_name: string | null }[];
  interview: { questions: number[] } | null;
}

function parseView(e: Engine): View {
  return JSON.parse(e.view()) as View;
}

function status(e: Engine): Phase {
  return JSON.parse(e.status()) as Phase;
}

function call(raw: string, what: string): Record<string, unknown> {
  const res = JSON.parse(raw) as { ok: boolean; error?: string; [k: string]: unknown };
  if (!res.ok) throw new Error(`${what}: ${res.error ?? 'error desconocido'}`);
  return res;
}

/** Juega una vida entera. La misma semilla, opciones y política dan el mismo resultado. */
export function playLife(
  seed: string,
  options: NewGameOptions,
  events: RawEvent[],
  policy: Policy = 'activa',
  playOpts: PlayOpts = {},
): LifeResult {
  const byId = new Map(events.map((e) => [e.id, e]));
  let e = new Engine(seed, JSON.stringify(options));
  const rand = makeRng(`${seed}-decisiones`);
  const fired: string[] = [];
  const ribbons = new Set<string>();
  let decisions = 0;
  let ph = status(e);
  let view: View | null = null;
  let grad: string | null = null;
  let target: string | null = null;
  let gradChecked = false;
  const wantRibbons = playOpts.collectRibbons !== false;

  const collect = () => {
    if (!wantRibbons || !view) return;
    for (const r of evaluateRibbons(view, !view.alive)) ribbons.add(r);
  };
  const refreshView = () => {
    view = parseView(e);
  };

  const generations = 1 + (playOpts.legacy ?? 0);
  for (let gen = 1; gen <= generations; gen++) {
  let guard = 0;
  while (ph.alive && guard < 130) {
    guard += 1;
    if (ph.can_tick) {
      call(e.tick(), 'tick');
      ph = status(e);
    }
    let inner = 0;
    while (ph.alive && (ph.pending.length > 0 || ph.interview) && inner < 30) {
      inner += 1;
      if (ph.interview) {
        const answers = ph.interview.questions.map((q) => BEST_ANSWERS[q] ?? 0);
        call(e.answer_interview(answers.join(',')), 'entrevista');
      } else {
        const p = ph.pending[0];
        const ev = byId.get(p.event_id);
        const n = ev ? ev.options.length : 1;
        let pick = Math.floor(rand() * n);
        if (playOpts.preferOps && ev) {
          const withOps = ev.options
            .map((o, i) => (Array.isArray(o.fx?.ops) && (o.fx.ops as unknown[]).length > 0 ? i : -1))
            .filter((i) => i >= 0);
          if (withOps.length > 0) pick = withOps[Math.floor(rand() * withOps.length)];
        } else if (playOpts.score && ev) {
          const scores = ev.options.map((o) => playOpts.score!(ev.id, (o.fx ?? {}) as Record<string, unknown>));
          const best = Math.max(...scores);
          if (best > 0) {
            const ties = scores.map((s, i) => (s === best ? i : -1)).filter((i) => i >= 0);
            pick = ties[Math.floor(rand() * ties.length)];
          }
        }
        call(e.choose(pick), `elegir ${p.event_id}`);
        decisions += 1;
        fired.push(p.event_id);
      }
      ph = status(e);
      if (wantRibbons) {
        refreshView();
        collect();
      }
    }
    if (!ph.alive) break;

    if (policy === 'activa') {
      refreshView();
      const v = view!;
      collect();
      const age = v.age;
      const idle = v.jail_years === 0 && v.interview === null && v.pending.length === 0;
      if (idle) {
        if (age >= 6) {
          if (!playOpts.lazyStudy) {
            try {
              call(e.activity('study'), 'study');
            } catch {
              /* sin acciones o sin edad */
            }
          }
          try {
            call(e.activity('leisure'), 'leisure');
          } catch {
            /* sin dinero o sin acciones */
          }
        }
        const person = v.people.find((p) => p.alive && p.kind === 'friend') ?? v.people.find((p) => p.alive);
        if (person && age >= 3) {
          try {
            call(e.person_action(person.id, 'talk'), 'talk');
          } catch {
            /* ya compartido este año */
          }
        }
        if (!gradChecked && grad === null) {
          const g = v.flags.find((f) => f.startsWith('grad_'));
          if (g) {
            const pid = g.slice('grad_'.length);
            const prog = v.programs.find((p) => p.id === pid);
            if (prog && prog.level >= 3) grad = pid;
            gradChecked = true;
          }
        }
        if (age >= 18 && !v.education.enroll && !v.job) {
          if (grad && (!playOpts.allowDoctorate || age > 30)) {
            if (!target) {
              const accessible = v.careers.filter(
                (c) =>
                  v.education.level >= c.req_edu &&
                  (c.req_program === grad || (!v.careers.some((x) => x.req_program === grad) && !c.req_program)),
              );
              if (accessible.length > 0) {
                target =
                  playOpts.career && accessible.some((c) => c.id === playOpts.career)
                    ? playOpts.career
                    : accessible[Math.floor(rand() * accessible.length)].id;
              }
            }
            if (target) {
              try {
                const r = call(e.start_interview(target), 'entrevista');
                const qs = r.questions as number[];
                call(e.answer_interview(qs.map((q) => BEST_ANSWERS[q] ?? 0).join(',')), 'respuestas');
              } catch {
                /* todavía no le contratan */
              }
            }
          } else if (age <= 30 && !playOpts.nonGradJob) {
            const programs = v.programs.filter(
              (p) =>
                (playOpts.allowDoctorate === true || p.id !== 'doctorate') &&
                (p.level >= 4 || (playOpts.allowVocational === true && p.level >= 3)) &&
                p.level > v.education.level &&
                v.education.level >= p.req_edu &&
                v.stats.intelligence >= p.req_int &&
                v.stats.health >= p.req_health,
            );
            if (programs.length > 0) {
              const pid = programs[Math.floor(rand() * programs.length)].id;
              try {
                call(e.enroll(pid), 'matrícula');
              } catch {
                /* requisitos no cumplidos */
              }
            }
          } else if (playOpts.nonGradJob) {
            if (!target) {
              const acc = v.careers.filter((c) => c.req_edu <= v.education.level && !c.req_program);
              if (acc.length > 0) target = acc[Math.floor(rand() * acc.length)].id;
            }
            if (target) {
              try {
                const r = call(e.start_interview(target), 'entrevista');
                const qs = r.questions as number[];
                call(e.answer_interview(qs.map((q) => BEST_ANSWERS[q] ?? 0).join(',')), 'respuestas');
              } catch {
                /* todavía no le contratan */
              }
            }
          }
        }
        if (playOpts.applyBeca && age >= 16 && age <= 35) {
          const b = parseView(e).education.beca;
          if (b.puede_solicitar) {
            try { call(e.apply_scholarship(), 'beca'); } catch { /* sin ventana */ }
          } else if (b.puede_reclamar) {
            try { call(e.appeal_scholarship(), 'reclamo de beca'); } catch { /* sin opción */ }
          }
        }
        if (playOpts.spend) {
          try { call(e.buy('house'), 'buy'); } catch { /* sin dinero */ }
          try { call(e.buy('car'), 'buy'); } catch { /* sin dinero */ }
          try { call(e.buy('business_large'), 'buy'); } catch { /* sin dinero */ }
          try { call(e.buy('business_small'), 'buy'); } catch { /* sin dinero */ }
          const v3 = parseView(e);
          if (v3.money > 100000) {
            try { call(e.invest('stocks', 25), 'invest'); } catch { /* nada */ }
            try { call(e.invest('crypto', 20), 'invest'); } catch { /* nada */ }
          }
        }
        ph = status(e);
        if (wantRibbons) {
          refreshView();
          collect();
        }
      }
    }
  }

  // Vista final para resumen y logros de cierre.
  const finalView: View = parseView(e);
  if (wantRibbons) {
    view = finalView;
    collect();
    for (const r of evaluateRibbons(finalView, true)) ribbons.add(r);
  }
  if (gen < generations && finalView.can_legacy) {
    const kid = finalView.people.find((p) => p.kind === 'child' && p.alive);
    if (kid) {
      try {
        e = e.legacy(kid.id);
        ph = status(e);
        view = null;
        grad = null;
        target = null;
        gradChecked = false;
        continue;
      } catch {
        /* sin legado */
      }
    }
  }
  const summary = finalView.summary;
  return {
    seed,
    age: finalView.age,
    decisions,
    fired,
    ribbons: [...ribbons],
    netWorth: finalView.net_worth,
    debt: finalView.assets.debt + finalView.education.student_debt,
    career: summary?.career ?? finalView.job?.career ?? null,
    cause: finalView.death?.cause ?? null,
  };
  }
  throw new Error('playLife: no llegó a jugarse ninguna generación');
}

export interface SimSummary {
  lives: LifeResult[];
  meanDecisions: number;
  meanDecisionsPer70: number;
  /* Media de decisiones en las vidas que llegan a 70 años o más. */
  meanDecisionsAt70: number;
  meanRibbons: number;
  uniqueRibbons: number;
  uniqueEvents: number;
  firedCount: Map<string, number>;
}

function summarize(lives: LifeResult[], firedCount: Map<string, number>): SimSummary {
  const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
  const meanDecisions = mean(lives.map((l) => l.decisions));
  const meanDecisionsPer70 = mean(lives.map((l) => (l.age > 0 ? (l.decisions * 70) / l.age : 0)));
  const old = lives.filter((l) => l.age >= 70);
  const meanDecisionsAt70 = mean(old.map((l) => l.decisions));
  const rib = new Set<string>();
  for (const l of lives) for (const r of l.ribbons) rib.add(r);
  return {
    lives,
    meanDecisions,
    meanDecisionsPer70,
    meanDecisionsAt70,
    meanRibbons: mean(lives.map((l) => l.ribbons.length)),
    uniqueRibbons: rib.size,
    uniqueEvents: firedCount.size,
    firedCount,
  };
}

/** Simula `n` vidas con semillas `prefijo-0000` … y opciones según `optsFor`. */
export function runSimulation(
  n: number,
  prefix: string,
  optsFor: (i: number) => NewGameOptions,
  policy: Policy,
  events: RawEvent[],
  playOpts: PlayOpts = {},
): SimSummary {
  const lives: LifeResult[] = [];
  const firedCount = new Map<string, number>();
  for (let i = 0; i < n; i++) {
    const seed = `${prefix}-${String(i).padStart(4, '0')}`;
    const life = playLife(seed, optsFor(i), events, policy, playOpts);
    lives.push(life);
    for (const id of life.fired) firedCount.set(id, (firedCount.get(id) ?? 0) + 1);
  }
  return summarize(lives, firedCount);
}

/** Como runSimulation, pero cede el hilo cada 2 vidas para que vitest siga respondiendo. */
export async function runSimulationAsync(
  n: number,
  prefix: string,
  optsFor: (i: number) => NewGameOptions,
  policy: Policy,
  events: RawEvent[],
  playOpts: PlayOpts = {},
): Promise<SimSummary> {
  const lives: LifeResult[] = [];
  const firedCount = new Map<string, number>();
  for (let i = 0; i < n; i++) {
    const seed = `${prefix}-${String(i).padStart(4, '0')}`;
    const life = playLife(seed, optsFor(i), events, policy, playOpts);
    lives.push(life);
    for (const id of life.fired) firedCount.set(id, (firedCount.get(id) ?? 0) + 1);
    if ((i + 1) % 2 === 0) await new Promise((r) => setImmediate(r));
  }
  return summarize(lives, firedCount);
}
