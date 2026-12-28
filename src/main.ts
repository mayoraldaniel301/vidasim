import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/instrument-sans';
import './styles.css';
import { registerSW } from 'virtual:pwa-register';
import { GameEngine, initEngine, type EngineResult, type NewGameOptions, type View } from './engine';
import { EVENTS } from './events';
import { getLang, money, setLang, t } from './i18n';
import * as store from './save';
import { evaluateRibbons } from './ribbons';
import { challengeDef, challengeGoalMet } from './challenges';
import { renderApp } from './views';
import { cardBlob, drawShareCard, jobTitle } from './card';
import type { AppState, Draft, Route } from './appstate';

const root = document.getElementById('app') as HTMLDivElement;
const toastEl = document.getElementById('toast') as HTMLDivElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let engine: GameEngine | null = null;
let slotId: string | null = null;
let state: AppState;
let prevSnap: Snap | null = null;
let lastDiaryUid = 0;
let lastPendingUid = 0;
let toastTimer = 0;
let audio: AudioContext | null = null;

interface Snap {
  happiness: number;
  health: number;
  intelligence: number;
  appearance: number;
  reputation: number;
  fame: number;
  money: number;
  net_worth: number;
}

const RANDOM_NAMES = ['Alex', 'Sam', 'Marta', 'Hugo', 'Luca', 'Nora', 'Iván', 'Sara', 'Dani', 'Emma', 'Leo', 'Vera', 'Mateo', 'Inés', 'Noah', 'Alba'];

// ------------------------------------------------------------------ utilidades

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function randomSeed(): string {
  try {
    const a = new Uint32Array(2);
    crypto.getRandomValues(a);
    return `${a[0].toString(36)}-${a[1].toString(36)}`;
  } catch {
    return `s-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`;
  }
}

function blankDraft(partial: Partial<Draft> = {}): Draft {
  return { name: '', sex: '', country: 'ES', family: null, seed: '', challenge: null, daily: null, ...partial };
}

function snapshot(v: View): Snap {
  return {
    happiness: v.stats.happiness,
    health: v.stats.health,
    intelligence: v.stats.intelligence,
    appearance: v.stats.appearance,
    reputation: v.stats.reputation,
    fame: v.stats.fame,
    money: v.money,
    net_worth: v.net_worth,
  };
}

function diff(a: View, b: View): AppState['deltas'] {
  const out: AppState['deltas'] = {};
  const keys: ('happiness' | 'health' | 'intelligence' | 'appearance' | 'reputation' | 'fame')[] = ['happiness', 'health', 'intelligence', 'appearance', 'reputation', 'fame'];
  for (const k of keys) {
    const d = b.stats[k] - a.stats[k];
    if (d !== 0) out[k] = d;
  }
  if (b.money !== a.money) out.money = b.money - a.money;
  if (b.net_worth !== a.net_worth) out.net_worth = b.net_worth - a.net_worth;
  return out;
}

function showToast(msg: string): void {
  toastEl.textContent = msg;
  toastEl.classList.add('is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove('is-visible'), 2800);
}

function beep(kind: 'tick' | 'choose' | 'ok' | 'bad'): void {
  if (!state.settings.sound) return;
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    audio = audio ?? new Ctor();
    if (audio.state === 'suspended') void audio.resume();
    const cfg = { tick: [330, 0.08, 'triangle'], choose: [440, 0.07, 'sine'], ok: [660, 0.12, 'sine'], bad: [180, 0.16, 'sawtooth'] } as const;
    const [freq, dur, type] = cfg[kind];
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.07, audio.currentTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + dur + 0.02);
  } catch {
    /* sin audio disponible */
  }
}

function buzz(ms: number): void {
  if (!state.settings.haptics) return;
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* sin vibración */
  }
}

function localizeError(msg: string): string {
  const key = (() => {
    if (msg.includes('dinero')) return 'toast.noMoney';
    if (msg.includes('entrevista este año')) return 'work.onePerYear';
    if (msg.includes('16 años') || msg.includes('Demasiado joven')) return 'work.minAge';
    if (msg.includes('prisión')) return 'work.jailed';
    if (msg.includes('Termina')) return 'work.onePerYear';
    return '';
  })();
  if (key) return t(key);
  if (getLang() === 'es' && msg) return msg;
  return t('toast.error');
}

// ------------------------------------------------------------------ ajustes y guardado

function applySettingsDom(): void {
  const s = state.settings;
  const el = document.documentElement;
  el.dataset.theme = s.theme;
  el.dataset.contrast = s.contrast ? 'high' : 'normal';
  el.dataset.text = String(s.textSize);
  setLang(s.lang);
  const metaEl = document.querySelector('meta[name="theme-color"]');
  if (metaEl) metaEl.setAttribute('content', s.theme === 'dark' ? '#0F1613' : '#EAF0E4');
}

function persistSettings(): void {
  store.saveSettings(state.settings);
}

function autosave(): void {
  if (!engine || !state.view) return;
  const now = Date.now();
  const existing = state.saves.find((s) => s.id === slotId);
  const id = slotId ?? store.newSlotId();
  slotId = id;
  const slot: store.SaveSlot = {
    id,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    engine: engine.save(),
    meta: store.metaFromView(state.view, existing?.meta.counted ?? false),
  };
  state.saves = [slot, ...state.saves.filter((s) => s.id !== id)].sort((a, b) => b.updatedAt - a.updatedAt);
  store.writeSaves({ lastId: id, saves: state.saves });
}

function onDeath(v: View): void {
  const sum = v.summary;
  const existing = state.saves.find((s) => s.id === slotId);
  if (sum && existing && !existing.meta.counted) {
    const m = state.meta;
    m.lives += 1;
    m.totalAge += sum.age;
    m.causes[sum.cause] = (m.causes[sum.cause] ?? 0) + 1;
    if (sum.career) m.careers[sum.career] = (m.careers[sum.career] ?? 0) + 1;
    if (v.challenge) {
      const done = challengeGoalMet(v.challenge, v);
      const prev = m.challenges[v.challenge] ?? { done: false, best: 0 };
      m.challenges[v.challenge] = { done: prev.done || done, best: Math.max(prev.best, sum.score) };
    }
    if (v.daily) {
      const runs = [
        ...(m.daily[v.daily] ?? []),
        { name: `${v.name} ${v.surname}`.trim(), age: sum.age, score: sum.score, cause: sum.cause, at: Date.now() },
      ]
        .sort((a, b) => b.score - a.score)
        .slice(0, 10);
      m.daily[v.daily] = runs;
    }
    store.writeMeta(m);
    existing.meta.counted = true;
  }
  state.route = 'summary';
  state.sheet = null;
  autosave();
  render();
}

function syncView(): void {
  if (!engine) return;
  const old = state.view;
  const v = engine.view();
  prevSnap = old ? snapshot(old) : null;
  state.deltas = old ? diff(old, v) : {};
  state.view = v;
  const earned = evaluateRibbons(v, !v.alive);
  const fresh = earned.filter((id) => !state.meta.ribbons.includes(id));
  if (fresh.length) {
    state.meta.ribbons.push(...fresh);
    store.writeMeta(state.meta);
  }
  state.newRibbons = fresh;
  if (!v.alive) {
    onDeath(v);
    return;
  }
  state.route = 'game';
  autosave();
  render();
}

// ------------------------------------------------------------------ animación tras render

function animateNumber(el: HTMLElement, from: number, to: number, fmt: (n: number) => string): void {
  const start = performance.now();
  const dur = 480;
  const step = (now: number) => {
    const k = Math.min(1, (now - start) / dur);
    const eased = 1 - Math.pow(1 - k, 3);
    el.textContent = fmt(from + (to - from) * eased);
    if (k < 1) requestAnimationFrame(step);
    else el.textContent = fmt(to);
  };
  requestAnimationFrame(step);
}

function afterRender(): void {
  const snap = prevSnap;
  prevSnap = null;
  const v = state.view;
  if (snap && v && !reduceMotion) {
    root.querySelectorAll<HTMLElement>('[data-bar]').forEach((el) => {
      const key = el.dataset.bar as keyof Snap | undefined;
      if (!key) return;
      const oldVal = Number(snap[key] ?? 0);
      const newVal = parseFloat(el.style.width || '0');
      if (oldVal === newVal) return;
      const from = newVal <= 0 ? 0.001 : Math.max(0.001, Math.min(1.4, oldVal / newVal));
      el.animate([{ transform: `scaleX(${from})` }, { transform: 'scaleX(1)' }], { duration: 520, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
    });
    root.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
      const key = el.dataset.count as 'money' | 'net_worth';
      const from = snap[key];
      const to = key === 'money' ? v.money : v.net_worth;
      if (from === to) return;
      const country = el.dataset.country ?? v.country;
      el.dataset.countValue = String(to);
      animateNumber(el, from, to, (n) => money(n, country));
    });
  }

  if (state.route === 'game' && v) {
    const feed = document.getElementById('feed');
    const last = v.diary.length ? v.diary[v.diary.length - 1].uid : 0;
    if (feed && last !== lastDiaryUid) {
      lastDiaryUid = last;
      if (feed.scrollHeight > feed.clientHeight + 4) feed.scrollTop = feed.scrollHeight;
      else if (window.matchMedia('(max-width: 1023px)').matches) {
        feed.querySelector('.feed-item:last-child')?.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    }
    const pid = v.pending[0]?.uid ?? 0;
    if (pid !== lastPendingUid) {
      lastPendingUid = pid;
      if (pid) {
        const card = document.getElementById('eventCard');
        if (card) {
          const r = card.getBoundingClientRect();
          const headerH = document.querySelector('.game-top')?.getBoundingClientRect().height ?? 0;
          if (r.top < headerH + 8 || r.bottom > window.innerHeight - 8) {
            card.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' });
          }
          card.focus({ preventScroll: true });
        }
      }
    }
  }

  if (state.openSaves) root.querySelector<HTMLElement>('.modal .icon-btn')?.focus({ preventScroll: true });
  else if (state.sheet) root.querySelector<HTMLElement>('.sheet .icon-btn')?.focus({ preventScroll: true });

  if (state.route === 'summary') void drawCardNow();
}

function render(): void {
  root.innerHTML = renderApp(state);
  afterRender();
}

function renderKeepScroll(): void {
  const y = window.scrollY;
  render();
  window.scrollTo(0, y);
}

// ------------------------------------------------------------------ tarjeta compartible

async function drawCardNow(): Promise<void> {
  const canvas = document.getElementById('shareCanvas') as HTMLCanvasElement | null;
  const v = state.view;
  if (!canvas || !v) return;
  const ids = (canvas.dataset.ribbons ?? '').split(',').filter(Boolean);
  try {
    if (document.fonts?.ready) await document.fonts.ready;
  } catch {
    /* fuentes no disponibles */
  }
  drawShareCard(canvas, v, ids, state.settings.theme);
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

async function downloadCard(): Promise<void> {
  const canvas = document.getElementById('shareCanvas') as HTMLCanvasElement | null;
  const v = state.view;
  if (!canvas || !v) return;
  try {
    const blob = await cardBlob(canvas);
    const slug = `${v.name}-${v.surname}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'vida';
    triggerDownload(blob, `vidasim-${slug}.png`);
  } catch {
    showToast(t('toast.error'));
  }
}

async function shareCard(): Promise<void> {
  const canvas = document.getElementById('shareCanvas') as HTMLCanvasElement | null;
  const v = state.view;
  if (!canvas || !v) return;
  await drawCardNow();
  const text = t('summary.shareText', {
    age: v.age,
    job: jobTitle(v) || t('summary.noJob'),
    worth: money(v.net_worth, v.country),
    cause: t('cause.' + (v.death?.cause ?? 'unknown')),
  });
  try {
    const blob = await cardBlob(canvas);
    const file = new File([blob], 'vidasim.png', { type: 'image/png' });
    const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
    if (nav.share && nav.canShare?.({ files: [file] })) {
      await nav.share({ files: [file], title: 'vidasim', text });
      showToast(t('summary.copied'));
      return;
    }
    if (nav.share) {
      await nav.share({ title: 'vidasim', text, url: location.href });
      return;
    }
    await navigator.clipboard?.writeText(text);
    showToast(t('summary.unsupported'));
  } catch (err) {
    if ((err as DOMException)?.name !== 'AbortError') showToast(t('summary.unsupported'));
  }
}

// ------------------------------------------------------------------ acciones de juego

function handleResult(res: EngineResult, okMsg?: string): boolean {
  if (!res.ok) {
    showToast(localizeError(res.error ?? ''));
    return false;
  }
  beep('ok');
  buzz(8);
  if (okMsg) showToast(okMsg);
  syncView();
  return true;
}

function doTick(): void {
  if (!engine || state.busy || !state.view) return;
  if (!state.view.can_tick) return;
  state.busy = true;
  const res = engine.tick();
  state.busy = false;
  if (!res.ok) {
    showToast(localizeError(res.error ?? ''));
    return;
  }
  beep('tick');
  buzz(14);
  syncView();
}

function doChoose(i: number): void {
  if (!engine || state.busy || !state.view) return;
  if (!state.view.pending.length) return;
  state.busy = true;
  const res = engine.choose(i);
  state.busy = false;
  if (!res.ok) {
    showToast(localizeError(res.error ?? ''));
    return;
  }
  beep('choose');
  buzz(10);
  syncView();
}

function startFromDraft(): void {
  const d = state.draft;
  const nameEl = document.getElementById('nameInput') as HTMLInputElement | null;
  const seedEl = document.getElementById('seedInput') as HTMLInputElement | null;
  if (nameEl) d.name = nameEl.value;
  if (seedEl && !d.daily) d.seed = seedEl.value;
  const ch = challengeDef(d.challenge);
  const opts: NewGameOptions = { country: d.country };
  if (d.name.trim()) opts.name = d.name.trim().slice(0, 18);
  if (d.sex === 'm' || d.sex === 'f') opts.sex = d.sex;
  const fam = ch?.family ?? d.family;
  if (fam !== null && fam !== undefined) opts.family_level = fam;
  if (d.challenge) opts.challenge = d.challenge;
  if (d.daily) opts.daily = d.daily;
  const seed = d.daily ? `daily-${d.daily}` : d.seed.trim() || randomSeed();
  try {
    engine = GameEngine.create(seed, opts);
  } catch {
    showToast(t('toast.error'));
    return;
  }
  slotId = null;
  prevSnap = null;
  lastDiaryUid = 0;
  lastPendingUid = 0;
  state.deltas = {};
  state.newRibbons = [];
  state.sheet = null;
  state.route = 'game';
  beep('tick');
  buzz(14);
  syncView();
  window.scrollTo(0, 0);
}

function openSlot(id: string): void {
  const slot = state.saves.find((s) => s.id === id);
  if (!slot) return;
  try {
    engine = GameEngine.load(slot.engine);
  } catch {
    showToast(t('toast.error'));
    return;
  }
  slotId = id;
  prevSnap = null;
  lastDiaryUid = 0;
  lastPendingUid = 0;
  state.deltas = {};
  state.newRibbons = [];
  const v = engine.view();
  state.view = v;
  state.openSaves = false;
  state.confirmDelete = null;
  state.sheet = null;
  state.route = v.alive ? 'game' : 'summary';
  autosave();
  render();
  window.scrollTo(0, 0);
}

function doLegacy(childId: number): void {
  if (!engine) return;
  try {
    engine = engine.legacy(childId);
  } catch {
    showToast(t('toast.error'));
    return;
  }
  slotId = null;
  prevSnap = null;
  lastDiaryUid = 0;
  lastPendingUid = 0;
  state.deltas = {};
  state.newRibbons = [];
  state.sheet = null;
  showToast(t('toast.legacy'));
  syncView();
  window.scrollTo(0, 0);
}

function submitInterview(form: HTMLFormElement): void {
  if (!engine || !state.view?.interview) return;
  const qs = state.view.interview.questions;
  const data = new FormData(form);
  const answers: number[] = [];
  for (let i = 0; i < qs.length; i++) {
    const val = data.get('q' + i);
    if (val === null) {
      showToast(getLang() === 'es' ? 'Responde a todas las preguntas.' : 'Answer every question.');
      return;
    }
    answers.push(Number(val));
  }
  const res = engine.answerInterview(answers);
  if (!res.ok) {
    showToast(localizeError(res.error ?? ''));
    return;
  }
  showToast(res.hired ? t('toast.hired') : t('toast.rejected'));
  beep(res.hired ? 'ok' : 'bad');
  buzz(10);
  syncView();
}

function onApply(id: string): void {
  if (!engine) return;
  const res = engine.startInterview(id);
  if (!res.ok) {
    showToast(localizeError(res.error ?? ''));
    return;
  }
  syncView();
}

function doExport(): void {
  triggerDownload(new Blob([store.exportAll()], { type: 'application/json' }), `vidasim-datos-${state.today}.json`);
  showToast(t('toast.exported'));
}

async function doImport(file: File): Promise<void> {
  try {
    const text = await file.text();
    const res = store.importAll(text);
    if (!res.ok) {
      showToast(t('toast.importError'));
      return;
    }
    state.saves = store.loadSaves().saves;
    state.meta = store.loadMeta();
    showToast(t('toast.imported'));
    render();
  } catch {
    showToast(t('toast.importError'));
  }
}

// ------------------------------------------------------------------ eventos del DOM

root.addEventListener('click', (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
  if (!el) return;
  const act = el.dataset.act ?? '';
  const id = el.dataset.id ?? '';
  const v = state.view;

  switch (act) {
    case 'go': {
      const route = (el.dataset.route ?? 'home') as Route;
      state.route = route;
      state.sheet = null;
      state.openSaves = false;
      state.confirmDelete = null;
      if (route === 'home') {
        state.saves = store.loadSaves().saves;
        state.meta = store.loadMeta();
      }
      render();
      window.scrollTo(0, 0);
      break;
    }
    case 'new-life': {
      state.draft = blankDraft();
      state.route = 'create';
      state.sheet = null;
      state.openSaves = false;
      render();
      window.scrollTo(0, 0);
      break;
    }
    case 'open-saves': {
      state.saves = store.loadSaves().saves;
      state.openSaves = true;
      state.confirmDelete = null;
      render();
      break;
    }
    case 'close-saves': {
      state.openSaves = false;
      state.confirmDelete = null;
      render();
      break;
    }
    case 'close-saves-backdrop': {
      if (e.target === el) {
        state.openSaves = false;
        state.confirmDelete = null;
        render();
      }
      break;
    }
    case 'open-slot':
      openSlot(id);
      break;
    case 'delete-slot':
      state.confirmDelete = id;
      render();
      break;
    case 'cancel-delete':
      state.confirmDelete = null;
      render();
      break;
    case 'confirm-delete': {
      state.saves = state.saves.filter((s) => s.id !== state.confirmDelete);
      store.writeSaves({ lastId: state.saves[0]?.id ?? null, saves: state.saves });
      if (slotId === state.confirmDelete) {
        slotId = null;
        engine = null;
        state.view = null;
        state.route = 'home';
      }
      state.confirmDelete = null;
      state.openSaves = state.route !== 'home' && state.saves.length > 0;
      showToast(t('toast.deleted'));
      render();
      break;
    }
    case 'create-sex':
      state.draft.sex = (el.dataset.v ?? '') as Draft['sex'];
      renderKeepScroll();
      break;
    case 'create-country':
      state.draft.country = el.dataset.v ?? 'ES';
      renderKeepScroll();
      break;
    case 'create-family': {
      const raw = el.dataset.v ?? 'r';
      state.draft.family = raw === 'r' ? null : Number(raw);
      renderKeepScroll();
      break;
    }
    case 'create-dice':
      state.draft.name = RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)];
      renderKeepScroll();
      break;
    case 'tick':
      doTick();
      break;
    case 'choose':
      doChoose(Number(el.dataset.i ?? '0'));
      break;
    case 'activity':
      if (engine) handleResult(engine.activity(id), t('toast.activity'));
      break;
    case 'person':
      if (engine) handleResult(engine.personAction(Number(id), el.dataset.do ?? ''), el.dataset.do === 'gift' ? t('toast.gift') : undefined);
      break;
    case 'enroll':
      if (engine) handleResult(engine.enroll(id), t('toast.enrolled'));
      break;
    case 'dropout':
      if (engine) handleResult(engine.dropout());
      break;
    case 'beca-apply':
      if (engine) handleResult(engine.applyScholarship(), t('toast.becaApplied'));
      break;
    case 'beca-appeal':
      if (engine) handleResult(engine.appealScholarship(), t('toast.becaAppealed'));
      break;
    case 'beca-repay':
      if (engine) handleResult(engine.repayScholarship(), t('toast.becaRepaid'));
      break;
    case 'apply':
      onApply(id);
      break;
    case 'interview-cancel':
      if (engine) {
        engine.cancelInterview();
        syncView();
      }
      break;
    case 'buy':
      if (engine) handleResult(engine.buy(id));
      break;
    case 'invest':
      if (engine) handleResult(engine.invest(id, Number(el.dataset.pct ?? '0')));
      break;
    case 'loan': {
      if (!engine || !v) break;
      const p = v.prices;
      const room = Math.max(0, Math.min(p.loan_limit - v.assets.debt, Math.floor(p.loan_limit / 2)));
      if (room > 0) handleResult(engine.loan(room), money(room, v.country));
      break;
    }
    case 'repay': {
      if (!engine || !v) break;
      const amount = Math.min(v.assets.debt, v.money);
      if (amount > 0) handleResult(engine.repay(amount));
      break;
    }
    case 'set-setting': {
      const key = el.dataset.key as 'theme' | 'lang' | 'textSize';
      const val = el.dataset.v ?? '';
      if (key === 'theme' && (val === 'light' || val === 'dark')) state.settings.theme = val;
      else if (key === 'lang' && (val === 'es' || val === 'en')) state.settings.lang = val;
      else if (key === 'textSize') state.settings.textSize = (Number(val) === 1 ? 1 : Number(val) === 2 ? 2 : 0);
      persistSettings();
      applySettingsDom();
      renderKeepScroll();
      break;
    }
    case 'toggle-setting': {
      const key = el.dataset.key as 'contrast' | 'sound' | 'haptics';
      state.settings[key] = !state.settings[key];
      persistSettings();
      applySettingsDom();
      renderKeepScroll();
      if (key === 'sound' && state.settings.sound) beep('ok');
      if (key === 'haptics' && state.settings.haptics) buzz(15);
      break;
    }
    case 'export':
      doExport();
      break;
    case 'import': {
      const input = document.getElementById('importFile') as HTMLInputElement | null;
      input?.click();
      break;
    }
    case 'open-sheet':
      state.sheet = el.dataset.sheet || null;
      render();
      break;
    case 'close-sheet-backdrop':
      if (e.target === el) {
        state.sheet = null;
        render();
      }
      break;
    case 'close-sheet':
      state.sheet = null;
      render();
      break;
    case 'start-challenge':
      state.draft = blankDraft({ challenge: id });
      state.route = 'create';
      render();
      window.scrollTo(0, 0);
      break;
    case 'start-daily':
      state.draft = blankDraft({ daily: state.today });
      state.route = 'create';
      render();
      window.scrollTo(0, 0);
      break;
    case 'legacy':
      doLegacy(Number(id));
      break;
    case 'download-card':
      void downloadCard();
      break;
    case 'share-card':
      void shareCard();
      break;
    default:
      break;
  }
});

root.addEventListener('submit', (e) => {
  const form = e.target as HTMLFormElement;
  if (form.id === 'createForm') {
    e.preventDefault();
    startFromDraft();
  } else if (form.id === 'interviewForm') {
    e.preventDefault();
    submitInterview(form);
  }
});

root.addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement;
  if (el.id === 'nameInput') state.draft.name = el.value;
  else if (el.id === 'seedInput') state.draft.seed = el.value;
});

root.addEventListener('change', (e) => {
  const el = e.target as HTMLInputElement;
  if (el.id === 'importFile' && el.files && el.files[0]) void doImport(el.files[0]);
});

window.addEventListener('keydown', (e) => {
  const key = e.key;
  const target = e.target as HTMLElement | null;
  const tag = target?.tagName ?? '';
  const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

  if (key === 'Escape') {
    if (state.openSaves) {
      state.openSaves = false;
      state.confirmDelete = null;
      render();
    } else if (state.sheet) {
      state.sheet = null;
      render();
    }
    return;
  }
  if (typing || state.openSaves) return;
  if (state.route !== 'game' || !state.view) return;
  const v = state.view;
  const pe = v.pending[0];
  if (pe) {
    if (key >= '1' && key <= '4') {
      e.preventDefault();
      doChoose(Number(key) - 1);
    }
    return;
  }
  if (key === ' ' || key === 'Enter') {
    if (tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY') return;
    if (state.sheet) return;
    if (!v.can_tick) return;
    e.preventDefault();
    doTick();
  }
});

// ------------------------------------------------------------------ arranque

async function boot(): Promise<void> {
  const settings = store.loadSettings();
  let hasStored = false;
  try {
    hasStored = Boolean(localStorage.getItem(store.KEYS.settings));
  } catch {
    hasStored = false;
  }
  if (!hasStored) {
    const nav = (navigator.language || 'es').toLowerCase();
    settings.lang = nav.startsWith('es') ? 'es' : 'en';
    settings.theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  const params = new URLSearchParams(location.search);
  const dailyParam = params.get('daily');
  const challengeParam = params.get('challenge');

  state = {
    route: 'home',
    view: null,
    saves: store.loadSaves().saves,
    meta: store.loadMeta(),
    settings,
    draft: blankDraft(),
    sheet: null,
    confirmDelete: null,
    deltas: {},
    newRibbons: [],
    today: todayIso(),
    openSaves: false,
    busy: false,
  };
  applySettingsDom();

  try {
    await initEngine(EVENTS);
  } catch {
    root.innerHTML = `<main class="boot-error"><h1>vidasim</h1><p>No se pudo cargar el motor. Recarga la página.</p></main>`;
    return;
  }

  if (dailyParam && /^\d{4}-\d{2}-\d{2}$/.test(dailyParam)) {
    state.draft = blankDraft({ daily: dailyParam });
    state.route = 'create';
  } else if (challengeParam && challengeDef(challengeParam)) {
    state.draft = blankDraft({ challenge: challengeParam });
    state.route = 'create';
  }
  render();

  if (import.meta.env.PROD) {
    registerSW({ immediate: true });
  }
}

void boot();
