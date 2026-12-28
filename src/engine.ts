// Capa fina sobre el motor WASM. Todo lo que devuelve el motor es JSON.
import init, { Engine, set_events } from './wasm/vidasim_engine.js';

export interface Stats {
  happiness: number;
  health: number;
  intelligence: number;
  appearance: number;
  reputation: number;
  fame: number;
}

export interface PendingEvent {
  uid: number;
  event_id: string;
  target_name: string | null;
}

export interface DiaryEntry {
  uid: number;
  age: number;
  year: number;
  kind: 'birth' | 'event' | 'death' | 'milestone';
  event_id: string | null;
  choice: number | null;
  msg: string | null;
  params: Record<string, string>;
}

export interface PersonView {
  id: number;
  name: string;
  kind: 'parent' | 'sibling' | 'friend' | 'partner' | 'spouse' | 'child';
  role: string;
  age: number;
  relation: number;
  traits: string[];
  alive: boolean;
  action_done: boolean;
}

export interface CareerInfo {
  id: string;
  base: number;
  max_level: number;
  growth: number;
  req_edu: number;
  req_program: string | null;
  key_stat: string;
  difficulty: number;
}

export interface ProgramInfo {
  id: string;
  level: number;
  years: number;
  cost: number;
  req_edu: number;
  req_int: number;
  req_health: number;
}

export interface JobView {
  career: string;
  level: number;
  max_level: number;
  years: number;
  performance: number;
  salary: number;
  net_salary: number;
}

export interface View {
  version: number;
  seed: string;
  alive: boolean;
  year: number;
  age: number;
  stage: string;
  name: string;
  surname: string;
  sex: 'm' | 'f';
  country: string;
  family_level: number;
  generation: number;
  challenge: string | null;
  daily: string | null;
  stats: Stats;
  money: number;
  net_worth: number;
  addiction: number;
  jail_years: number;
  retired: boolean;
  pension: number;
  years_worked: number;
  flags: string[];
  job: JobView | null;
  education: {
    level: number;
    enroll: { program: string; years_left: number } | null;
    grade: number;
    student_debt: number;
    scholarship: boolean;
    beca: {
      activa: boolean;
      tipo: string;
      cuantia: number;
      concedida_curso: number;
      motivo: string;
      anos: number;
      racha: number;
      devolver: number;
      por_decimas: boolean;
      nota_media: number;
      aprobadas_curso: number;
      suspensas_curso: number;
      creditos_aprobados: number;
      creditos_suspensos: number;
      puede_solicitar: boolean;
      puede_reclamar: boolean;
    };
  };
  assets: { house: number; car: number; stocks: number; crypto: number; business: number; debt: number };
  cycle: number;
  actions_left: number;
  people: PersonView[];
  pending: PendingEvent[];
  interview: { career: string; questions: number[] } | null;
  diary: DiaryEntry[];
  death: { cause: string; age: number; year: number } | null;
  summary: {
    age: number;
    year: number;
    cause: string;
    net_worth: number;
    score: number;
    generation: number;
    children: number;
    married: boolean;
    career: string | null;
    career_level: number;
    edu_level: number;
  } | null;
  can_tick: boolean;
  can_legacy: boolean;
  careers: CareerInfo[];
  programs: ProgramInfo[];
  prices: {
    house: number[];
    car: number[];
    business_small: number;
    business_large: number;
    loan_limit: number;
  };
}

export interface EngineResult {
  ok: boolean;
  error?: string;
  [key: string]: unknown;
}

export interface NewGameOptions {
  name?: string;
  sex?: 'm' | 'f';
  country?: string;
  family_level?: number;
  challenge?: string;
  daily?: string;
}

let ready: Promise<number> | null = null;

/** Inicializa el módulo WASM y carga los eventos una sola vez. */
export function initEngine(events: unknown[]): Promise<number> {
  if (!ready) {
    ready = (async () => {
      await init();
      return set_events(JSON.stringify(events));
    })();
  }
  return ready;
}

function parse<T>(raw: string): T {
  return JSON.parse(raw) as T;
}

export class GameEngine {
  private constructor(private e: Engine) {}

  static create(seed: string, opts: NewGameOptions): GameEngine {
    return new GameEngine(new Engine(seed, JSON.stringify(opts)));
  }

  static load(saveJson: string): GameEngine {
    return new GameEngine(Engine.load(saveJson));
  }

  save(): string {
    return this.e.save();
  }

  view(): View {
    return parse<View>(this.e.view());
  }

  tick(): EngineResult {
    return parse<EngineResult>(this.e.tick());
  }

  choose(option: number): EngineResult {
    return parse<EngineResult>(this.e.choose(option));
  }

  activity(id: string): EngineResult {
    return parse<EngineResult>(this.e.activity(id));
  }

  personAction(personId: number, action: string): EngineResult {
    return parse<EngineResult>(this.e.person_action(personId, action));
  }

  startInterview(careerId: string): EngineResult {
    return parse<EngineResult>(this.e.start_interview(careerId));
  }

  cancelInterview(): EngineResult {
    return parse<EngineResult>(this.e.cancel_interview());
  }

  answerInterview(answers: number[]): EngineResult {
    return parse<EngineResult>(this.e.answer_interview(answers.join(',')));
  }

  enroll(programId: string): EngineResult {
    return parse<EngineResult>(this.e.enroll(programId));
  }

  dropout(): EngineResult {
    return parse<EngineResult>(this.e.dropout());
  }

  applyScholarship(): EngineResult {
    return parse<EngineResult>(this.e.apply_scholarship());
  }

  appealScholarship(): EngineResult {
    return parse<EngineResult>(this.e.appeal_scholarship());
  }

  repayScholarship(): EngineResult {
    return parse<EngineResult>(this.e.repay_scholarship());
  }

  buy(what: string): EngineResult {
    return parse<EngineResult>(this.e.buy(what));
  }

  invest(kind: string, pct: number): EngineResult {
    return parse<EngineResult>(this.e.invest(kind, pct));
  }

  loan(amount: number): EngineResult {
    return parse<EngineResult>(this.e.loan(BigInt(Math.round(amount))));
  }

  repay(amount: number): EngineResult {
    return parse<EngineResult>(this.e.repay(BigInt(Math.round(amount))));
  }

  legacy(childId: number): GameEngine {
    return new GameEngine(this.e.legacy(childId));
  }
}
