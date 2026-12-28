// Vistas: funciones puras de estado -> HTML. Los clics se resuelven en main.ts con data-act.
import type { View, DiaryEntry, PersonView } from './engine';
import { COUNTRIES, countryInfo, getLang, hasKey, money, num, prettyDate, t } from './i18n';
import { characterSvg, escapeHtml as esc, icon, logoMark, wordmark } from './ui';
import { EVENTS, getEvent, localized } from './events';
import { RIBBONS } from './ribbons';
import { jobTitle } from './card';
import { CHALLENGES, challengeDef, challengeGoalMet } from './challenges';
import type { AppState, DeltaKey } from './appstate';

const STAT_KEYS: { key: 'happiness' | 'health' | 'intelligence' | 'appearance'; icon: string }[] = [
  { key: 'happiness', icon: 'smile' },
  { key: 'health', icon: 'heart' },
  { key: 'intelligence', icon: 'brain' },
  { key: 'appearance', icon: 'sparkle' },
];

const ACTIVITIES: { id: string; icon: string; cost: number; minAge: number }[] = [
  { id: 'study', icon: 'book', cost: 0, minAge: 6 },
  { id: 'gym', icon: 'dumbbell', cost: 30, minAge: 14 },
  { id: 'doctor', icon: 'stethoscope', cost: 80, minAge: 0 },
  { id: 'night_out', icon: 'moon', cost: 60, minAge: 16 },
  { id: 'travel', icon: 'plane', cost: 300, minAge: 18 },
  { id: 'leisure', icon: 'coffee', cost: 25, minAge: 0 },
  { id: 'hobby', icon: 'palette', cost: 35, minAge: 0 },
  { id: 'meditate', icon: 'leaf', cost: 0, minAge: 10 },
];

export function ageText(n: number): string {
  return t('game.age', { n });
}

export function stageLabel(v: View): string {
  return t('stage.' + (v.alive ? v.stage : 'dead'));
}

export function activityCost(id: string, v: View): number {
  const a = ACTIVITIES.find((x) => x.id === id);
  if (!a) return 0;
  if (id === 'travel' && v.age < 18) return 0;
  return a.cost * 10 * countryInfo(v.country).cost;
}

export function programCost(p: { cost: number }, v: View): number {
  return p.cost * 10 * countryInfo(v.country).cost;
}

// ------------------------------------------------------------------ piezas

function topbar(title: string, sub = ''): string {
  return `<header class="topbar">
    <button class="brand-btn" data-act="go" data-route="home" aria-label="${esc(t('nav.home'))}">${logoMark(34)}${wordmark('sm')}</button>
    <div class="topbar-title"><h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div>
    <button class="btn btn-ghost btn-sm" data-act="go" data-route="home" aria-label="${esc(t('nav.home'))}">${icon('arrowLeft', 18)}<span>${esc(t('nav.home'))}</span></button>
  </header>`;
}

function deltaBadge(key: DeltaKey, deltas: AppState['deltas']): string {
  const d = deltas[key];
  if (!d) return '';
  return `<span class="delta ${d > 0 ? 'up' : 'down'}">${d > 0 ? '+' : '−'}${Math.abs(d)}</span>`;
}

function statBar(v: View, key: 'happiness' | 'health' | 'intelligence' | 'appearance', ic: string, s: AppState): string {
  const value = v.stats[key];
  const low = value < 25 ? ' is-low' : '';
  return `<div class="stat-row" data-stat="${key}">
    <div class="stat-head">
      <span class="stat-name">${icon(ic, 18)}<span>${esc(t('stat.' + key))}</span></span>
      <span class="stat-value"><span data-stat-num="${key}">${value}</span>${deltaBadge(key, s.deltas)}</span>
    </div>
    <div class="bar" role="meter" aria-label="${esc(t('stat.' + key))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}">
      <div class="bar-fill${low}" data-bar="${key}" style="width:${value}%"></div>
    </div>
  </div>`;
}

function profileCard(v: View, s: AppState): string {
  const challenge = challengeDef(v.challenge);
  const lang = getLang();
  return `<section class="card profile-card" aria-label="${esc(t('a11y.portrait', { name: v.name }))}">
    <div class="portrait-wrap">
      ${characterSvg(v.alive ? v.stage : 'retired', v.name + v.surname + v.seed)}
      <span class="stage-chip">${esc(stageLabel(v))}</span>
    </div>
    <h2 class="profile-name">${esc(v.name)} <span>${esc(v.surname)}</span></h2>
    <p class="profile-meta">${esc(ageText(v.age))} · ${esc(t('game.born', { year: v.year - v.age }))}</p>
    <div class="chips">
      <span class="chip chip-quiet">${esc(countryInfo(v.country).name[lang])}</span>
      ${v.generation > 1 ? `<span class="chip chip-quiet">${esc(t('game.generation', { n: v.generation }))}</span>` : ''}
      ${challenge ? `<span class="chip chip-accent">${esc(t('game.challenge', { name: t('challenge.' + challenge.id + '.name') }))}</span>` : ''}
      ${v.daily ? `<span class="chip chip-accent">${esc(t('game.daily'))}</span>` : ''}
    </div>
    <div class="stats" aria-label="${esc(t('a11y.stats'))}">
      ${STAT_KEYS.map((k) => statBar(v, k.key, k.icon, s)).join('')}
    </div>
    <div class="money-row">
      <div class="money-main"><span class="money-label">${icon('wallet', 16)} ${esc(t('fin.cash'))}</span><strong data-count="money" data-country="${v.country}">${esc(money(v.money, v.country))}</strong></div>
      <div class="money-sub"><span>${esc(t('fin.netWorth'))}</span><span data-count="net_worth" data-country="${v.country}">${esc(money(v.net_worth, v.country))}</span></div>
    </div>
    <dl class="mini-stats">
      <div><dt>${icon('badge', 16)} ${esc(t('stat.reputation'))}</dt><dd>${v.stats.reputation}${deltaBadge('reputation', s.deltas)}</dd></div>
      <div><dt>${icon('flame', 16)} ${esc(t('stat.fame'))}</dt><dd>${v.stats.fame}${deltaBadge('fame', s.deltas)}</dd></div>
      <div><dt>${icon('briefcase', 16)} ${esc(t('summary.profession'))}</dt><dd>${esc(jobTitle(v) || t('work.none'))}</dd></div>
    </dl>
  </section>`;
}

// ------------------------------------------------------------------ diario

function diaryParams(e: DiaryEntry, v: View): Record<string, string> {
  const lang = getLang();
  const out: Record<string, string> = { age: String(e.age), target: (e.params.target ?? '').trim(), name: v.name };
  for (const [k, val] of Object.entries(e.params)) {
    if (k === 'career') out[k] = t('career.' + val);
    else if (k === 'program') out[k] = t('program.' + val);
    else if (k === 'country') out[k] = countryInfo(val).name[lang];
    else if (k === 'cause') out[k] = t('cause.' + val);
    else if (k === 'kind') {
      out.who = e.params.role ? t('who.' + e.params.role) : hasKey('who.' + val) ? t('who.' + val) : t('who.other');
    } else if (k === 'role') {
      if (val) out.who = t('who.' + val);
    } else if (k === 'rank') out[k] = t('jobLevel.' + val);
    else if (k === 'home') out[k] = t('fin.house.' + val);
    else if (k === 'car') out[k] = t('fin.car.' + val);
    else if (k === 'biz') out[k] = val === 'business_small' ? t('fin.businessSmall') : t('fin.businessLarge');
    else if (k === 'amount' || k === 'pension') out[k] = money(Number(val), v.country, lang);
    else out[k] = val;
  }
  return out;
}

function diaryLine(e: DiaryEntry, v: View): { ic: string; title: string; detail: string } {
  const lang = getLang();
  if (e.kind === 'event') {
    const ev = getEvent(e.event_id);
    const target = (e.params.target ?? '').trim();
    const title = localized(ev?.title, lang, target || null);
    const opt = ev && e.choice !== null ? ev.options[e.choice] : undefined;
    return { ic: 'badge', title: title || '—', detail: localized(opt?.label, lang, target || null) };
  }
  const raw = e.msg ?? '';
  const params = diaryParams(e, v);
  const title = t('msg.' + raw, params);
  let ic = 'sparkle';
  if (raw === 'death') ic = 'heart';
  else if (raw === 'person_died') ic = 'users';
  else if (raw === 'graduated' || raw === 'enrolled' || raw === 'scholarship' || raw.startsWith('beca_') || raw === 'course_repeated') ic = 'graduation';
  else if (raw === 'hired' || raw === 'promoted' || raw === 'fired' || raw === 'retired' || raw === 'retired_poor') ic = 'briefcase';
  else if (raw.startsWith('bought') || raw === 'inheritance' || raw === 'in_debt' || raw === 'debt_warning' || raw === 'debt_capped' || raw === 'loan') ic = 'wallet';
  else if (raw === 'married' || raw === 'partner' || raw === 'child_born' || raw === 'divorced') ic = 'heart';
  else if (raw === 'sentenced' || raw === 'jail_year' || raw === 'released') ic = 'lock';
  return { ic, title, detail: '' };
}

function diaryItem(e: DiaryEntry, v: View): string {
  const line = diaryLine(e, v);
  return `<div class="feed-item kind-${e.kind}" data-uid="${e.uid}">
    <span class="feed-icon" aria-hidden="true">${icon(line.ic, 16)}</span>
    <div class="feed-body">
      <p class="feed-title">${esc(line.title)}</p>
      ${line.detail ? `<p class="feed-detail">${esc(line.detail)}</p>` : ''}
    </div>
  </div>`;
}

function diaryFeed(v: View): string {
  const groups: { first: DiaryEntry; html: string[] }[] = [];
  for (const e of v.diary) {
    const html = diaryItem(e, v);
    const last = groups[groups.length - 1];
    if (!last || last.first.age !== e.age) groups.push({ first: e, html: [html] });
    else last.html.push(html);
  }
  const body = groups
    .map(
      (g) => `<li class="feed-group">
        <div class="feed-year"><span class="year-stamp">${g.first.age}</span><span class="year-meta">${esc(t('game.yearRow', { year: g.first.year, age: g.first.age }))}</span></div>
        ${g.html.join('')}
      </li>`,
    )
    .join('');
  return `<div class="feed" id="feed" tabindex="0" aria-label="${esc(t('a11y.feed'))}">
    ${groups.length === 0 ? `<p class="empty">${esc(t('game.feedEmpty'))}</p>` : `<ul class="feed-list">${body}</ul>`}
  </div>`;
}

function eventCard(v: View): string {
  const pe = v.pending[0];
  if (!pe) return '';
  const ev = getEvent(pe.event_id);
  if (!ev) return '';
  const lang = getLang();
  const target = (pe.target_name ?? '').trim();
  const title = localized(ev.title, lang, target || null);
  const text = localized(ev.text, lang, target || null);
  const rarityLabel = t('rarity.' + ev.rarity);
  return `<article class="event-card rarity-${esc(ev.rarity)}" id="eventCard" role="region" aria-labelledby="eventTitle" tabindex="-1">
    <header class="event-head">
      <span class="rarity"><span class="rarity-dot" aria-hidden="true"></span>${esc(rarityLabel)}</span>
      <span class="event-kind">${esc(t('game.decision'))}</span>
    </header>
    <h2 id="eventTitle" class="event-title">${esc(title)}</h2>
    <p class="event-text">${esc(text)}</p>
    <div class="event-options" role="group" aria-label="${esc(t('game.decision'))}">
      ${ev.options
        .map(
          (o, i) =>
            `<button type="button" class="option-btn" data-act="choose" data-i="${i}"><kbd aria-hidden="true">${i + 1}</kbd><span>${esc(localized(o.label, lang, target || null))}</span></button>`,
        )
        .join('')}
    </div>
    <p class="event-hint">${esc(t('game.chooseHint'))} <span class="kbd-hint">${esc(t('game.chooseKeys'))}</span></p>
  </article>`;
}

// ------------------------------------------------------------------ paneles

function panel(title: string, ic: string, body: string, extraClass = ''): string {
  return `<section class="card panel ${extraClass}">
    <header class="panel-head"><h3>${icon(ic, 18)}<span>${esc(title)}</span></h3></header>
    ${body}
  </section>`;
}

function activitiesPanel(v: View, _s: AppState): string {
  const locked = !v.can_tick || v.jail_years > 0;
  const moneyNow = v.money;
  const body = `<p class="panel-hint">${esc(t('panel.activitiesHint'))}</p>
    <div class="activity-list">
      ${ACTIVITIES.map((a) => {
        const cost = activityCost(a.id, v);
        const noMoney = moneyNow < cost;
        const tooYoung = v.age < a.minAge;
        const disabled = locked || v.actions_left === 0 || noMoney || tooYoung;
        const reason = tooYoung ? t('edu.tooYoung') : noMoney ? t('toast.noMoney') : '';
        return `<button type="button" class="activity-btn" data-act="activity" data-id="${a.id}" ${disabled ? 'disabled' : ''} title="${esc(reason)}">
          <span class="act-ic">${icon(a.icon, 18)}</span>
          <span class="act-text"><strong>${esc(t('activity.' + a.id))}</strong><small>${esc(t('activity.' + a.id + '.desc'))}</small></span>
          <span class="act-cost">${cost === 0 ? esc(t('activity.free')) : esc(money(cost, v.country))}</span>
        </button>`;
      }).join('')}
    </div>
    <p class="panel-foot" aria-live="polite">${esc(
      v.actions_left === 0 ? t('activity.leftNone') : v.actions_left === 1 ? t('activity.leftOne') : t('activity.left', { n: v.actions_left }),
    )}</p>`;
  return panel(t('panel.activities'), 'sparkle', body, 'panel-activities');
}

function personRow(p: PersonView, _v: View, locked: boolean): string {
  const initial = (p.name.trim()[0] ?? '?').toUpperCase();
  const alive = p.alive;
  const acts: [string, string, string][] = [
    ['talk', 'smile', 'talk'],
    ['gift', 'heart', 'gift'],
    ['help', 'users', 'help'],
    ['argue', 'flame', 'argue'],
  ];
  return `<li class="person ${alive ? '' : 'is-gone'}" data-person="${p.id}">
    <div class="person-head">
      <span class="avatar" aria-hidden="true">${esc(initial)}</span>
      <div class="person-info">
        <strong>${esc(p.name)}</strong>
        <span class="person-meta">${esc(t('person.kind.' + p.kind))} · ${esc(t('person.age', { n: p.age }))}</span>
        <span class="person-traits">${p.traits.map((tr) => esc(t('trait.' + tr))).join(' · ')}</span>
      </div>
      <span class="rel-badge" title="${esc(t('person.relation'))}">${p.relation}</span>
    </div>
    <div class="bar bar-thin" role="meter" aria-label="${esc(t('person.relation'))} ${esc(p.name)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p.relation}">
      <div class="bar-fill rel${p.relation < 25 ? ' is-low' : ''}" data-bar-person="${p.id}" style="width:${p.relation}%"></div>
    </div>
    ${alive
      ? `<div class="person-actions">
          ${acts
            .map(
              ([act, ic, key]) =>
                `<button type="button" class="mini-btn" data-act="person" data-id="${p.id}" data-do="${act}" ${locked || p.action_done ? 'disabled' : ''}>${icon(ic, 15)}<span>${esc(t('person.action.' + key))}</span></button>`,
            )
            .join('')}
        </div>
        ${p.action_done ? `<p class="panel-foot">${esc(t('person.actionDone'))}</p>` : ''}`
      : `<p class="panel-foot">${esc(t('person.gone'))}</p>`}
  </li>`;
}

function peoplePanel(v: View, _s: AppState): string {
  const locked = !v.can_tick || v.jail_years > 0;
  const alive = v.people.filter((p) => p.alive);
  const gone = v.people.filter((p) => !p.alive);
  const body =
    alive.length + gone.length === 0
      ? `<p class="empty">${esc(t('person.empty'))}</p>`
      : `<ul class="people-list">
          ${alive.map((p) => personRow(p, v, locked)).join('')}
          ${gone.map((p) => personRow(p, v, locked)).join('')}
        </ul>`;
  return panel(t('panel.people'), 'users', body, 'panel-people');
}

function eligibility(prog: View['programs'][number], v: View): { ok: boolean; reason: string } {
  if (v.job) return { ok: false, reason: t('edu.enrolled') + ' / ' + t('panel.work') };
  if (v.age < 16) return { ok: false, reason: t('edu.tooYoung') };
  if (prog.level >= 4 && v.age < 17) return { ok: false, reason: t('edu.2') };
  if (v.education.level < prog.req_edu) return { ok: false, reason: t('edu.reqEdu', { level: t('edu.' + prog.req_edu) }) };
  if (prog.id === 'doctorate' && v.education.level < 5) return { ok: false, reason: t('edu.5') };
  if (v.stats.intelligence < prog.req_int) return { ok: false, reason: t('edu.reqInt', { n: prog.req_int }) };
  if (v.stats.health < prog.req_health) return { ok: false, reason: t('edu.reqHealth', { n: prog.req_health }) };
  return { ok: true, reason: '' };
}

function studiesPanel(v: View, _s: AppState): string {
  const e = v.education;
  const locked = !v.can_tick || v.jail_years > 0;
  const b = e.beca;
  let becaHtml = '';
  if (b.activa) {
    becaHtml += `<p class="ok-line">${icon('check', 15)} ${esc(t('edu.becaActive', { tipo: t('beca.tipo.' + b.tipo), amount: money(b.cuantia, v.country), n: b.anos }))}</p>`;
  } else if (b.motivo && b.motivo !== 'concedida' && b.motivo !== 'fin_etapa' && b.motivo !== 'abandono') {
    becaHtml += `<p class="warn-line">${esc(t('edu.becaDenied', { reason: t('beca.motivo.' + b.motivo) }))}</p>`;
  }
  if (b.devolver > 0) {
    becaHtml += `<p class="warn-line">${esc(t('edu.becaDebt', { amount: money(b.devolver, v.country) }))}</p><button type="button" class="btn btn-ghost btn-sm" data-act="beca-repay" ${locked ? 'disabled' : ''}>${esc(t('edu.becaRepay'))}</button>`;
  }
  if (b.puede_solicitar) {
    becaHtml += `<button type="button" class="btn btn-soft btn-sm" data-act="beca-apply" ${locked ? 'disabled' : ''}>${esc(t('edu.becaApply'))}</button>`;
  } else if (b.puede_reclamar) {
    becaHtml += `<button type="button" class="btn btn-ghost btn-sm" data-act="beca-appeal" ${locked ? 'disabled' : ''}>${esc(t('edu.becaAppeal'))}</button>`;
  }
  let current = '';
  if (e.enroll) {
    current = `<div class="status-block">
      <p class="status-main">${icon('graduation', 18)} ${esc(t('edu.enrolled', { program: t('program.' + e.enroll.program) }))}</p>
      <p class="panel-foot">${esc(t('edu.yearsLeft', { n: e.enroll.years_left }))} · ${esc(t('edu.grade'))} ${e.grade}</p>
      <div class="bar bar-thin" role="meter" aria-label="${esc(t('edu.grade'))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${e.grade}"><div class="bar-fill" style="width:${e.grade}%"></div></div>
      <p class="panel-foot">${esc(t('edu.expediente', { nota: b.nota_media, ok: b.aprobadas_curso, ko: b.suspensas_curso }))}</p>
      ${becaHtml || `<p class="panel-foot">${esc(t('edu.noScholarship'))}</p>`}
      <button type="button" class="btn btn-ghost btn-sm" data-act="dropout" ${locked ? 'disabled' : ''}>${esc(t('edu.dropout'))}</button>
    </div>`;
  } else {
    current = `<div class="status-block">
      <p class="status-main">${icon('graduation', 18)} ${esc(t('edu.' + e.level))}</p>
      <p class="panel-foot">${esc(t('edu.notEnrolled'))}</p>
      ${e.student_debt > 0 ? `<p class="warn-line">${esc(t('edu.debt'))}: ${esc(money(e.student_debt, v.country))}</p>` : ''}
      ${becaHtml}
    </div>`;
  }
  const list = v.programs
    .map((p) => {
      const el = eligibility(p, v);
      const canClick = el.ok && !locked;
      return `<li class="job-row">
        <div class="job-main">
          <strong>${esc(t('program.' + p.id))}</strong>
          <span class="job-meta">${esc(t('edu.' + p.level))} · ${esc(t('edu.years', { n: p.years }))} · ${esc(t('edu.costYear', { amount: money(programCost(p, v), v.country) }))}</span>
          <span class="job-req">${esc(t('edu.reqEdu', { level: t('edu.' + p.req_edu) }))}${p.req_int > 0 ? ' · ' + esc(t('edu.reqInt', { n: p.req_int })) : ''}${p.req_health > 0 ? ' · ' + esc(t('edu.reqHealth', { n: p.req_health })) : ''}</span>
        </div>
        <button type="button" class="btn btn-sm btn-soft" data-act="enroll" data-id="${p.id}" ${canClick ? '' : 'disabled'} title="${esc(el.reason)}">${esc(t('edu.enroll'))}</button>
      </li>`;
    })
    .join('');
  const body = `${current}
    <details class="disclosure">
      <summary>${icon('plus', 16)}<span>${esc(t('edu.programs'))}</span><span class="count">${v.programs.length}</span></summary>
      <ul class="job-list">${list}</ul>
    </details>`;
  return panel(t('panel.studies'), 'graduation', body, 'panel-studies');
}

function interviewBlock(v: View): string {
  const iv = v.interview!;
  const lang = getLang();
  return `<div class="interview" id="interview">
    <h4 class="interview-title">${esc(t('work.interview', { career: t('career.' + iv.career) }))}</h4>
    <p class="panel-foot">${esc(t('work.interviewHint'))}</p>
    <form id="interviewForm">
      ${iv.questions
        .map((q, qi) => {
          const opts = [0, 1, 2]
            .map(
              (oi) =>
                `<label class="radio-row"><input type="radio" name="q${qi}" value="${oi}" ${qi === 0 && oi === 0 ? '' : ''} /><span>${esc(t(`work.q${q}${'abc'[oi]}`))}</span></label>`,
            )
            .join('');
          return `<fieldset class="q-block"><legend><span class="q-num">${qi + 1}</span> ${esc(t('work.q' + q))}</legend>${opts}</fieldset>`;
        })
        .join('')}
      <div class="btn-row">
        <button type="submit" class="btn btn-primary btn-sm">${esc(t('work.submit'))}</button>
        <button type="button" class="btn btn-ghost btn-sm" data-act="interview-cancel">${esc(t('work.cancel'))}</button>
      </div>
      <p class="panel-foot">${esc(lang === 'es' ? 'Elige una respuesta en cada pregunta.' : 'Pick one answer per question.')}</p>
    </form>
  </div>`;
}

function workPanel(v: View, _s: AppState): string {
  const locked = !v.can_tick || v.jail_years > 0;
  if (v.interview) return panel(t('panel.work'), 'briefcase', interviewBlock(v), 'panel-work');
  let current = '';
  if (v.jail_years > 0) {
    current = `<p class="status-main">${icon('lock', 18)} ${esc(t('work.jailed'))}</p>`;
  } else if (v.job) {
    const j = v.job;
    current = `<div class="status-block">
      <p class="status-main">${icon('briefcase', 18)} ${esc(jobTitle(v))}</p>
      <p class="panel-foot">${esc(t('work.level', { n: j.level + 1, max: j.max_level + 1 }))} · ${esc(t('work.years', { n: j.years }))}</p>
      <p class="panel-foot">${esc(t('work.salary', { amount: money(j.salary, v.country) }))} · ${esc(t('work.net', { amount: money(j.net_salary, v.country) }))}</p>
      <div class="perf-row"><span>${esc(t('work.perf'))}</span><span>${j.performance}%</span></div>
      <div class="bar bar-thin" role="meter" aria-label="${esc(t('work.perf'))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${j.performance}"><div class="bar-fill${j.performance < 35 ? ' is-low' : ''}" data-bar="performance" style="width:${j.performance}%"></div></div>
    </div>`;
  } else if (v.retired) {
    current = `<div class="status-block">
      <p class="status-main">${icon('clock', 18)} ${esc(t('work.retired'))}</p>
      <p class="panel-foot">${esc(t('work.pension', { amount: money(v.pension, v.country) }))}</p>
    </div>`;
  } else if (v.education.enroll) {
    current = `<div class="status-block"><p class="status-main">${icon('graduation', 18)} ${esc(t('edu.enrolled', { program: t('program.' + v.education.enroll.program) }))}</p></div>`;
  } else {
    current = `<div class="status-block"><p class="status-main">${icon('briefcase', 18)} ${esc(t('work.none'))}</p></div>`;
  }

  const c = countryInfo(v.country);
  const jobs = [...v.careers]
    .map((job) => {
      let reason = '';
      if (v.retired) reason = t('work.retired');
      else if (v.jail_years > 0) reason = t('work.jailed');
      else if (v.education.enroll) reason = t('edu.enrolled', { program: t('program.' + v.education.enroll.program) });
      else if (v.age < 16) reason = t('work.minAge');
      else if (v.age < 18 && v.education.level < 2 && job.req_edu >= 2) reason = t('edu.2');
      else if (v.education.level < job.req_edu) reason = t('work.reqEdu', { level: t('edu.' + job.req_edu) });
      else if (job.req_program && !v.flags.includes('grad_' + job.req_program)) reason = t('work.reqProgram', { program: t('program.' + job.req_program) });
      const ok = reason === '' && !locked;
      const approx = Math.round(job.base * c.cost * v.cycle);
      return { job, reason, ok, approx };
    })
    .sort((a, b) => Number(b.ok) - Number(a.ok) || a.job.req_edu - b.job.req_edu || b.job.base - a.job.base);

  const list = jobs
    .map(
      ({ job, reason, ok, approx }) => `<li class="job-row${ok ? '' : ' is-locked'}">
        <div class="job-main">
          <strong>${esc(t('career.' + job.id))}</strong>
          <span class="job-meta">${esc(t('work.salary', { amount: money(approx, v.country) }))}</span>
          <span class="job-req">${esc(job.req_program ? t('work.reqProgram', { program: t('program.' + job.req_program) }) : job.req_edu > 0 ? t('work.reqEdu', { level: t('edu.' + job.req_edu) }) : t('work.reqNone'))} · ${esc(t('work.keyStat', { stat: t('stat.' + job.key_stat) }))}${reason && reason !== t('work.onePerYear') ? ` · ${esc(reason)}` : ''}</span>
        </div>
        <button type="button" class="btn btn-sm btn-soft" data-act="apply" data-id="${job.id}" ${ok ? '' : 'disabled'} title="${esc(reason)}">${esc(t('work.apply'))}</button>
      </li>`,
    )
    .join('');

  const body = `${current}
    ${v.retired ? '' : `<p class="panel-foot">${esc(t('work.onePerYear'))}</p>`}
    <details class="disclosure" ${v.job || v.age >= 16 ? '' : ''}>
      <summary>${icon('plus', 16)}<span>${esc(v.job ? t('work.change') : t('work.applyList'))}</span><span class="count">${v.careers.length}</span></summary>
      <ul class="job-list">${list}</ul>
    </details>`;
  return panel(t('panel.work'), 'briefcase', body, 'panel-work');
}

function moneyPanel(v: View, _s: AppState): string {
  const p = v.prices;
  const a = v.assets;
  const locked = !v.can_tick || v.jail_years > 0;
  const c = v.cycle;
  const cycleKey = c >= 1.08 ? 'boom' : c <= 0.92 ? 'bust' : 'normal';
  const cyclePct = Math.round((c - 1) * 100);
  const cash = v.money;
  const nextHouse = a.house < 4 ? p.house[a.house] : null;
  const nextCar = a.car < 3 ? p.car[a.car] : null;
  const loanRoom = Math.max(0, Math.min(p.loan_limit - a.debt, Math.floor(p.loan_limit / 2)));
  const repay = Math.min(a.debt, cash);

  const assets = `<div class="fin-block">
    <h4>${esc(t('fin.assets'))}</h4>
    <div class="fin-row"><span>${icon('home', 16)} ${esc(t('fin.house'))}</span><strong>${esc(a.house > 0 ? t('fin.house.' + a.house) : t('fin.none'))}</strong></div>
    ${nextHouse !== null ? `<button type="button" class="btn btn-soft btn-sm btn-block" data-act="buy" data-id="house" ${locked || cash < nextHouse ? 'disabled' : ''}>${esc(t('fin.upgrade', { asset: t('fin.house.' + (a.house + 1)), price: money(nextHouse, v.country) }))}</button>` : `<p class="panel-foot">${esc(t('fin.maxed'))}</p>`}
    <div class="fin-row"><span>${icon('car', 16)} ${esc(t('fin.car'))}</span><strong>${esc(a.car > 0 ? t('fin.car.' + a.car) : t('fin.none'))}</strong></div>
    ${nextCar !== null ? `<button type="button" class="btn btn-soft btn-sm btn-block" data-act="buy" data-id="car" ${locked || cash < nextCar ? 'disabled' : ''}>${esc(t('fin.upgrade', { asset: t('fin.car.' + (a.car + 1)), price: money(nextCar, v.country) }))}</button>` : `<p class="panel-foot">${esc(t('fin.maxed'))}</p>`}
  </div>`;

  const invest = `<div class="fin-block">
    <h4>${esc(t('fin.invest'))}</h4>
    <div class="fin-row"><span>${icon('coins', 16)} ${esc(t('fin.stocks'))}</span><strong>${esc(money(a.stocks, v.country))}</strong></div>
    <p class="panel-foot">${esc(t('fin.stocksDesc'))}</p>
    <div class="btn-row">
      <button type="button" class="btn btn-soft btn-sm" data-act="invest" data-id="stocks" data-pct="25" ${locked || cash <= 0 ? 'disabled' : ''}>+25%</button>
      <button type="button" class="btn btn-soft btn-sm" data-act="invest" data-id="stocks" data-pct="50" ${locked || cash <= 0 ? 'disabled' : ''}>+50%</button>
      <button type="button" class="btn btn-ghost btn-sm" data-act="invest" data-id="stocks" data-pct="-25" ${locked || a.stocks <= 0 ? 'disabled' : ''}>−25%</button>
      <button type="button" class="btn btn-ghost btn-sm" data-act="invest" data-id="stocks" data-pct="-50" ${locked || a.stocks <= 0 ? 'disabled' : ''}>−50%</button>
    </div>
    <div class="fin-row"><span>${icon('sparkle', 16)} ${esc(t('fin.crypto'))}</span><strong>${esc(money(a.crypto, v.country))}</strong></div>
    <p class="panel-foot">${esc(t('fin.cryptoDesc'))}</p>
    <div class="btn-row">
      <button type="button" class="btn btn-soft btn-sm" data-act="invest" data-id="crypto" data-pct="25" ${locked || cash <= 0 ? 'disabled' : ''}>+25%</button>
      <button type="button" class="btn btn-soft btn-sm" data-act="invest" data-id="crypto" data-pct="50" ${locked || cash <= 0 ? 'disabled' : ''}>+50%</button>
      <button type="button" class="btn btn-ghost btn-sm" data-act="invest" data-id="crypto" data-pct="-25" ${locked || a.crypto <= 0 ? 'disabled' : ''}>−25%</button>
      <button type="button" class="btn btn-ghost btn-sm" data-act="invest" data-id="crypto" data-pct="-50" ${locked || a.crypto <= 0 ? 'disabled' : ''}>−50%</button>
    </div>
    <div class="fin-row"><span>${icon('briefcase', 16)} ${esc(t('fin.business'))}</span><strong>${esc(a.business > 0 ? money(a.business, v.country) : t('fin.none'))}</strong></div>
    <p class="panel-foot">${esc(t('fin.businessDesc'))}</p>
    ${a.business === 0
      ? `<div class="btn-row">
          <button type="button" class="btn btn-soft btn-sm" data-act="buy" data-id="business_small" ${locked || cash < p.business_small ? 'disabled' : ''}>${esc(t('fin.buyBusiness', { asset: t('fin.businessSmall'), price: money(p.business_small, v.country) }))}</button>
          <button type="button" class="btn btn-soft btn-sm" data-act="buy" data-id="business_large" ${locked || cash < p.business_large ? 'disabled' : ''}>${esc(t('fin.buyBusiness', { asset: t('fin.businessLarge'), price: money(p.business_large, v.country) }))}</button>
        </div>`
      : ''}
  </div>`;

  const debts = `<div class="fin-block">
    <h4>${esc(t('panel.debts'))}</h4>
    <div class="fin-row"><span>${icon('wallet', 16)} ${esc(t('fin.debt'))}</span><strong class="${a.debt > 0 ? 'neg' : ''}">${esc(money(a.debt, v.country))}</strong></div>
    <div class="fin-row"><span>${icon('graduation', 16)} ${esc(t('fin.studentDebt'))}</span><strong class="${v.education.student_debt > 0 ? 'neg' : ''}">${esc(money(v.education.student_debt, v.country))}</strong></div>
    <p class="panel-foot">${esc(t('fin.loanLimit', { amount: money(p.loan_limit, v.country) }))}</p>
    <div class="btn-row">
      <button type="button" class="btn btn-soft btn-sm" data-act="loan" ${locked || loanRoom <= 0 ? 'disabled' : ''}>${esc(t('fin.loan'))} · ${esc(money(loanRoom, v.country))}</button>
      <button type="button" class="btn btn-ghost btn-sm" data-act="repay" ${locked || repay <= 0 ? 'disabled' : ''}>${esc(t('fin.repay'))}</button>
    </div>
    <p class="panel-foot">${esc(t('fin.interest'))}</p>
  </div>`;

  const body = `<div class="fin-summary">
      <div class="fin-stat"><span>${esc(t('fin.cash'))}</span><strong data-count="money" data-country="${v.country}">${esc(money(cash, v.country))}</strong></div>
      <div class="fin-stat"><span>${esc(t('fin.netWorth'))}</span><strong>${esc(money(v.net_worth, v.country))}</strong></div>
      <div class="fin-stat"><span>${esc(t('fin.market'))}</span><strong>${esc(t('fin.cycle.' + cycleKey))} <small>${cyclePct >= 0 ? '+' : '−'}${Math.abs(cyclePct)}%</small></strong></div>
    </div>
    ${v.jail_years > 0 ? `<p class="warn-line">${esc(t('fin.jailed'))}</p>` : ''}
    ${assets}${invest}${debts}`;
  return panel(t('panel.money'), 'wallet', body, 'panel-money');
}

// ------------------------------------------------------------------ pantallas

export function renderHome(s: AppState): string {
  const lang = getLang();
  const runs = s.meta.daily[s.today] ?? [];
  const best = runs[0];
  const dateLabel = prettyDate(s.today, lang);
  const alive = s.saves.filter((x) => x.meta.alive).length;
  return `<div class="home">
    <header class="home-top">
      <div class="brand">${logoMark(38)}${wordmark('md')}</div>
      <button class="btn btn-ghost btn-sm" data-act="go" data-route="settings">${icon('settings', 18)}<span>${esc(t('home.settings'))}</span></button>
    </header>
    <main id="main" class="home-main">
      <section class="hero">
        <div class="hero-copy">
          <p class="hero-kicker">${icon('sparkle', 16)} ${esc(t('home.kicker'))}</p>
          <h1 class="hero-title">${esc(t('home.title'))}</h1>
          <p class="hero-sub">${esc(t('home.subtitle'))}</p>
          <div class="hero-actions">
            <button class="btn btn-primary btn-lg" data-act="new-life">${icon('play', 20)}<span>${esc(t('home.new'))}</span></button>
            <button class="btn btn-soft btn-lg" data-act="open-saves">${icon('users', 20)}<span>${esc(t('home.continue'))}${alive > 0 ? ` <span class="badge-count">${alive}</span>` : ''}</span></button>
          </div>
          <div class="hero-links">
            <button class="btn btn-ghost" data-act="go" data-route="challenges">${icon('trophy', 18)}<span>${esc(t('home.challenges'))}</span></button>
            <button class="btn btn-ghost" data-act="go" data-route="ribbons">${icon('medal', 18)}<span>${esc(t('home.ribbons'))}</span></button>
            <span class="ribbon-count">${esc(t('ribbons.progress', { done: s.meta.ribbons.length, total: RIBBONS.length }))}</span>
          </div>
        </div>
        <div class="hero-art">
          <article class="ticket" aria-label="${esc(t('home.demoTitle'))}">
            <div class="ticket-perf" aria-hidden="true"></div>
            <header class="ticket-head">
              <span class="ticket-kicker">${esc(t('home.demoTitle'))}</span>
              <span class="ticket-stamp" aria-hidden="true">37</span>
            </header>
            <div class="ticket-person">
              <div class="ticket-portrait">${characterSvg('adult', 'Marta')}</div>
              <div>
                <h2>${esc(t('home.demoName'))}</h2>
                <p>${esc(t('home.demoJob'))}</p>
              </div>
            </div>
            <ul class="ticket-feed">
              <li><span class="ticket-age">31</span><span>${esc(t('home.demoEntry1'))}</span></li>
              <li><span class="ticket-age">37</span><span>${esc(t('home.demoEntry2'))}</span></li>
              <li><span class="ticket-age">54</span><span>${esc(t('home.demoEntry3'))}</span></li>
            </ul>
            <div class="ticket-bars" aria-hidden="true">
              <div class="ticket-bar"><span style="width:78%"></span></div>
              <div class="ticket-bar"><span style="width:64%"></span></div>
              <div class="ticket-bar"><span style="width:88%"></span></div>
            </div>
          </article>
        </div>
      </section>

      <section class="daily-card card" aria-labelledby="dailyTitle">
        <div class="daily-copy">
          <h2 id="dailyTitle">${icon('clock', 20)} ${esc(t('home.dailyTitle'))}</h2>
          <p>${esc(t('home.dailyText', { date: dateLabel }))}</p>
          <p class="panel-foot">${esc(best ? t('home.dailyBest', { score: best.score }) : t('home.dailyDone'))}</p>
        </div>
        <button class="btn btn-accent" data-act="start-daily">${icon('play', 18)}<span>${esc(t('home.dailyPlay'))}</span></button>
      </section>

      <section class="how" aria-labelledby="howTitle">
        <h2 id="howTitle">${esc(t('home.howTitle'))}</h2>
        <ol class="how-list">
          <li><span class="how-step">1</span><p>${esc(t('home.how1'))}</p></li>
          <li><span class="how-step">2</span><p>${esc(t('home.how2'))}</p></li>
          <li><span class="how-step">3</span><p>${esc(t('home.how3'))}</p></li>
        </ol>
      </section>

      <section class="saves-preview" aria-labelledby="savesPreviewTitle">
        <div class="section-head">
          <h2 id="savesPreviewTitle">${esc(t('home.saves'))}</h2>
          ${s.saves.length > 0 ? `<button class="btn btn-ghost btn-sm" data-act="open-saves">${esc(t('saves.title'))} ${icon('arrowRight', 16)}</button>` : ''}
        </div>
        ${s.saves.length === 0
          ? `<p class="empty">${esc(t('home.noSaves'))}</p>`
          : `<ul class="saves-inline">${s.saves.slice(0, 3).map((slot) => saveRow(slot, false)).join('')}</ul>`}
      </section>
    </main>
    <footer class="home-footer">
      <span>${esc(t('home.footer'))}</span>
    </footer>
  </div>`;
}

function saveRow(slot: import('./save').SaveSlot, withDelete = true): string {
  const m = slot.meta;
  const lang = getLang();
  const isConfirm = false;
  void isConfirm;
  return `<li class="save-row ${m.alive ? '' : 'is-dead'}">
    <button type="button" class="save-main" data-act="open-slot" data-id="${esc(slot.id)}">
      <span class="save-avatar" aria-hidden="true">${esc((m.name[0] ?? '?').toUpperCase())}</span>
      <span class="save-info">
        <strong>${esc(m.name)} ${esc(m.surname)}</strong>
        <span>${esc(ageText(m.age))} · ${esc(m.alive ? t('saves.alive') : t('saves.dead'))} · ${esc(countryInfo(m.country).name[lang])} · ${esc(t('saves.year', { year: m.year }))}</span>
      </span>
      <span class="save-tag">${esc(m.alive ? t('stage.' + m.stage) : t('stage.dead'))}</span>
    </button>
    ${withDelete ? `<button type="button" class="btn btn-ghost btn-sm" data-act="delete-slot" data-id="${esc(slot.id)}" aria-label="${esc(t('saves.delete'))} ${esc(m.name)}">${icon('x', 16)}</button>` : ''}
  </li>`;
}

export function renderSavesOverlay(s: AppState): string {
  if (!s.openSaves) return '';
  const confirm = s.confirmDelete ? s.saves.find((x) => x.id === s.confirmDelete) : null;
  return `<div class="overlay" data-act="close-saves-backdrop">
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="savesTitle">
      <div class="modal-head">
        <h2 id="savesTitle">${esc(t('saves.title'))}</h2>
        <button type="button" class="icon-btn" data-act="close-saves" aria-label="${esc(t('a11y.close'))}">${icon('x', 20)}</button>
      </div>
      <p class="panel-foot">${esc(t('saves.subtitle'))}</p>
      ${s.saves.length === 0
        ? `<p class="empty">${esc(t('saves.empty'))}</p>`
        : `<ul class="saves-list">${s.saves
            .map((slot) =>
              confirm && confirm.id === slot.id
                ? `<li class="save-row save-confirm"><p>${esc(t('saves.confirm', { name: slot.meta.name }))}</p><div class="btn-row"><button type="button" class="btn btn-danger btn-sm" data-act="confirm-delete" data-id="${esc(slot.id)}">${esc(t('saves.yes'))}</button><button type="button" class="btn btn-ghost btn-sm" data-act="cancel-delete">${esc(t('saves.no'))}</button></div></li>`
                : saveRow(slot, true),
            )
            .join('')}</ul>`}
      <div class="modal-foot"><button type="button" class="btn btn-soft btn-block" data-act="close-saves">${esc(t('saves.close'))}</button></div>
    </div>
  </div>`;
}

export function renderCreate(s: AppState): string {
  const lang = getLang();
  const d = s.draft;
  const ch = challengeDef(d.challenge);
  const familyFixed = ch?.family !== null && ch !== undefined;
  const famValue = familyFixed ? ch!.family : d.family;
  const famOptions: { v: string; label: string }[] = [{ v: 'r', label: t('create.familyRandom') }];
  for (let i = 0; i <= 4; i++) famOptions.push({ v: String(i), label: t('create.family.' + i) });
  if (familyFixed) famOptions.splice(0, famOptions.length, { v: String(ch!.family), label: t('create.family.' + ch!.family) });
  return `<div class="page">
    ${topbar(t('create.title'), t('create.subtitle'))}
    <main id="main" class="create-main">
      <form id="createForm" class="card create-card" novalidate>
        ${ch ? `<p class="note note-accent">${icon('trophy', 18)} ${esc(t(ch.family !== null ? 'create.challengeNoteFamily' : 'create.challengeNote', { name: t('challenge.' + ch.id + '.name') }))}</p>` : ''}
        ${d.daily ? `<p class="note note-accent">${icon('clock', 18)} ${esc(t('create.dailyNote', { date: prettyDate(d.daily, lang) }))}</p>` : ''}
        <div class="field">
          <label for="nameInput">${esc(t('create.name'))}</label>
          <div class="input-row">
            <input id="nameInput" name="name" type="text" maxlength="18" autocomplete="off" spellcheck="false" placeholder="${esc(t('create.namePlaceholder'))}" value="${esc(d.name)}" />
            <button type="button" class="btn btn-soft" data-act="create-dice" aria-label="${esc(t('create.sexRandom'))} ${esc(t('create.name'))}">${icon('sparkle', 18)}<span>${esc(t('create.sexRandom'))}</span></button>
          </div>
        </div>

        <fieldset class="field">
          <legend>${esc(t('create.sex'))}</legend>
          <div class="seg" role="group" aria-label="${esc(t('create.sex'))}">
            ${[
              ['m', t('create.sexM')],
              ['f', t('create.sexF')],
              ['', t('create.sexRandom')],
            ]
              .map(([val, label]) => `<button type="button" class="seg-btn" data-act="create-sex" data-v="${val}" aria-pressed="${d.sex === val}">${esc(label)}</button>`)
              .join('')}
          </div>
        </fieldset>

        <fieldset class="field">
          <legend>${esc(t('create.country'))}</legend>
          <div class="country-grid" role="group" aria-label="${esc(t('create.country'))}">
            ${COUNTRIES.map((c) => {
              const selected = d.country === c.code;
              return `<button type="button" class="country-btn" data-act="create-country" data-v="${c.code}" aria-pressed="${selected}">
                <span class="country-flag" aria-hidden="true">${c.code}</span>
                <span class="country-name">${esc(c.name[lang])}</span>
                <span class="country-meta"><span class="econ-dots" aria-hidden="true">${[0, 1, 2, 3, 4].map((i) => `<i class="${i <= c.econ ? 'on' : ''}"></i>`).join('')}</span> ${esc(t('create.econ'))} ${c.econ + 1}/5 · ${esc(t('create.lifeExp'))} ${String(c.lifeExp).replace('.', lang === 'es' ? ',' : '.')}</span>
              </button>`;
            }).join('')}
          </div>
        </fieldset>

        <fieldset class="field">
          <legend>${esc(t('create.family'))}</legend>
          ${familyFixed ? `<p class="panel-foot">${esc(t('create.familyFixed'))}</p>` : ''}
          <div class="seg seg-wrap" role="group" aria-label="${esc(t('create.family'))}">
            ${famOptions.map((o) => `<button type="button" class="seg-btn" data-act="create-family" data-v="${o.v}" aria-pressed="${familyFixed ? true : o.v === 'r' ? d.family === null : d.family === Number(o.v)}" ${familyFixed ? 'disabled' : ''}>${esc(o.label)}</button>`).join('')}
          </div>
          <p class="panel-foot">${esc(t('create.lifeExp'))}: ${esc(String(countryInfo(d.country).lifeExp).replace('.', lang === 'es' ? ',' : '.'))}</p>
        </fieldset>

        <div class="field">
          <label for="seedInput">${esc(t('create.seed'))}</label>
          <input id="seedInput" name="seed" type="text" maxlength="40" autocomplete="off" spellcheck="false" placeholder="${esc(t('create.seedPlaceholder'))}" value="${esc(d.seed)}" ${d.daily ? 'disabled' : ''} />
          <p class="panel-foot">${esc(d.daily ? t('create.dailyNote', { date: prettyDate(d.daily, lang) }) : t('create.seedHint'))}</p>
        </div>

        <div class="btn-row create-actions">
          <button type="submit" class="btn btn-primary btn-lg">${icon('play', 20)}<span>${esc(t('create.start'))}</span></button>
          <button type="button" class="btn btn-ghost btn-lg" data-act="go" data-route="home">${esc(t('create.cancel'))}</button>
        </div>
        ${famValue !== null && famValue !== undefined ? '' : ''}
      </form>
    </main>
  </div>`;
}

function sheetContent(s: AppState, v: View): string {
  switch (s.sheet) {
    case 'activities':
      return activitiesPanel(v, s);
    case 'people':
      return peoplePanel(v, s);
    case 'money':
      return moneyPanel(v, s);
    case 'more':
      return studiesPanel(v, s) + workPanel(v, s);
    default:
      return '';
  }
}

export function renderGame(s: AppState): string {
  const v = s.view!;
  const lang = getLang();
  const pe = v.pending[0];
  const jailed = v.jail_years > 0;
  const tickDisabled = !v.can_tick;
  const tickLabel = pe ? t('game.decision') : t('game.tick');
  const sheetPanel = s.sheet ? sheetContent(s, v) : '';

  return `<div class="game-shell">
    <header class="game-top">
      <h1 class="sr-only">${esc(v.name)} ${esc(v.surname)} · ${esc(ageText(v.age))}</h1>
      <button class="brand-btn" data-act="go" data-route="home" aria-label="${esc(t('nav.home'))}">${logoMark(34)}${wordmark('sm')}</button>
      <div class="game-top-mid">
        <span class="top-chip">${esc(t('game.yearRow', { year: v.year, age: v.age }))}</span>
        ${v.challenge ? `<span class="chip chip-accent">${icon('trophy', 14)} ${esc(t('challenge.' + v.challenge + '.name'))}</span>` : ''}
      </div>
      <nav class="top-nav" aria-label="${esc(t('a11y.topMenu'))}">
        <button class="btn btn-ghost btn-sm" data-act="go" data-route="home" aria-label="${esc(t('nav.home'))}">${icon('home', 18)}<span>${esc(t('nav.home'))}</span></button>
        <button class="btn btn-ghost btn-sm" data-act="go" data-route="challenges" aria-label="${esc(t('nav.challenges'))}">${icon('trophy', 18)}<span class="hide-sm">${esc(t('nav.challenges'))}</span></button>
        <button class="btn btn-ghost btn-sm" data-act="open-saves" aria-label="${esc(t('saves.title'))}">${icon('users', 18)}<span class="hide-sm">${esc(t('saves.title'))}</span></button>
        <button class="btn btn-ghost btn-sm" data-act="go" data-route="settings" aria-label="${esc(t('nav.settings'))}">${icon('settings', 18)}<span class="hide-sm">${esc(t('nav.settings'))}</span></button>
      </nav>
    </header>

    <main id="main" class="game-grid">
      <aside class="col-left" aria-label="${esc(t('a11y.stats'))}">
        ${profileCard(v, s)}
        <p class="autosave-note">${icon('check', 14)} ${esc(t('toast.saved'))} <span class="kbd-hint"><kbd>${esc(t('key.space'))}</kbd> / <kbd>${esc(t('key.enter'))}</kbd> ${esc(t('game.tickHint'))} · <kbd>${esc(t('key.digits'))}</kbd> ${esc(t('game.decision'))}</span></p>
      </aside>

      <section class="col-center" aria-label="${esc(t('a11y.gameMain'))}">
        <div class="age-card card ${pe ? 'has-event' : ''}">
          <div class="age-left">
            <span class="age-stamp" aria-hidden="true"><span class="age-num">${v.age}</span><span class="age-unit">${esc(t('game.age', { n: '' }).trim())}</span></span>
            <div class="age-info">
              <p class="age-stage">${esc(stageLabel(v))}</p>
              <p class="age-meta">${esc(v.name)} · ${esc(countryInfo(v.country).name[lang])}${v.generation > 1 ? ` · ${esc(t('game.generation', { n: v.generation }))}` : ''}</p>
              ${jailed ? `<p class="warn-line">${icon('lock', 15)} ${esc(v.jail_years === 1 ? t('game.jailedOne') : t('game.jailed', { n: v.jail_years }))}</p>` : ''}
              ${v.addiction > 0 ? `<p class="warn-line">${esc(lang === 'es' ? `Adicción: ${v.addiction}%` : `Addiction: ${v.addiction}%`)}</p>` : ''}
            </div>
          </div>
          <button type="button" class="btn btn-primary btn-xl tick-btn" id="tickBtn" data-act="tick" ${tickDisabled ? 'disabled' : ''}>
            ${pe ? icon('badge', 22) : icon('play', 22)}<span>${esc(tickLabel)}</span>
            <span class="tick-hint" aria-hidden="true"><kbd>${esc(lang === 'es' ? 'Espacio' : 'Space')}</kbd></span>
          </button>
        </div>

        <div id="event-slot">${pe ? eventCard(v) : ''}</div>

        <section class="card feed-card" aria-labelledby="feedTitle">
          <header class="panel-head"><h2 id="feedTitle">${icon('book', 18)}<span>${esc(t('game.feed'))}</span></h2></header>
          ${diaryFeed(v)}
        </section>
      </section>

      <aside class="col-right" aria-label="${esc(t('a11y.actions'))}">
        ${activitiesPanel(v, s)}
        ${studiesPanel(v, s)}
        ${workPanel(v, s)}
        ${moneyPanel(v, s)}
        ${peoplePanel(v, s)}
      </aside>
    </main>

    <nav class="bottom-nav" aria-label="${esc(t('a11y.sections'))}">
      <button type="button" class="bn-btn ${s.sheet === null ? 'is-active' : ''}" data-act="open-sheet" data-sheet="" aria-pressed="${s.sheet === null}">${icon('book', 20)}<span>${esc(lang === 'es' ? 'Vida' : 'Life')}</span></button>
      <button type="button" class="bn-btn ${s.sheet === 'activities' ? 'is-active' : ''}" data-act="open-sheet" data-sheet="activities" aria-pressed="${s.sheet === 'activities'}">${icon('sparkle', 20)}<span>${esc(lang === 'es' ? 'Hacer' : 'Do')}</span></button>
      <button type="button" class="bn-btn ${s.sheet === 'people' ? 'is-active' : ''}" data-act="open-sheet" data-sheet="people" aria-pressed="${s.sheet === 'people'}">${icon('users', 20)}<span>${esc(lang === 'es' ? 'Gente' : 'People')}</span></button>
      <button type="button" class="bn-btn ${s.sheet === 'money' ? 'is-active' : ''}" data-act="open-sheet" data-sheet="money" aria-pressed="${s.sheet === 'money'}">${icon('wallet', 20)}<span>${esc(lang === 'es' ? 'Dinero' : 'Money')}</span></button>
      <button type="button" class="bn-btn ${s.sheet === 'more' ? 'is-active' : ''}" data-act="open-sheet" data-sheet="more" aria-pressed="${s.sheet === 'more'}">${icon('graduation', 20)}<span>${esc(lang === 'es' ? 'Estudios' : 'Study')}</span></button>
    </nav>

    ${s.sheet !== null
      ? `<div class="sheet-backdrop" data-act="close-sheet-backdrop">
          <section class="sheet" role="dialog" aria-modal="true" aria-label="${esc(t('a11y.menu'))}">
            <div class="sheet-head">
              <span class="sheet-grab" aria-hidden="true"></span>
              <button type="button" class="icon-btn" data-act="close-sheet" aria-label="${esc(t('a11y.close'))}">${icon('x', 20)}</button>
            </div>
            <div class="sheet-body">${sheetPanel}</div>
          </section>
        </div>`
      : ''}
  </div>`;
}

export function renderSummary(s: AppState): string {
  const v = s.view!;
  const lang = getLang();
  const sum = v.summary;
  const done = v.challenge ? challengeGoalMet(v.challenge, v) : false;
  const children = v.people.filter((p) => p.kind === 'child' && p.alive);
  const owned = new Set(s.meta.ribbons);
  const earned = RIBBONS.filter((r) => owned.has(r.id) && (s.newRibbons.includes(r.id) || s.meta.ribbons.includes(r.id)));
  void earned;
  const fresh = s.newRibbons.length > 0 ? RIBBONS.filter((r) => s.newRibbons.includes(r.id)) : RIBBONS.filter((r) => owned.has(r.id));
  const ribbonIdsForCard = (fresh.length ? fresh : RIBBONS.filter((r) => owned.has(r.id))).slice(0, 6).map((r) => r.id);
  return `<div class="page summary-page">
    ${topbar(t('summary.title'), t('summary.subtitle'))}
    <main id="main" class="summary-main">
      <section class="card summary-card">
        <div class="summary-head">
          <div class="summary-portrait">${characterSvg('retired', v.name + v.surname + v.seed)}</div>
          <div class="summary-title">
            <p class="hero-kicker">${esc(t('summary.generation', { n: v.generation }))} · ${esc(countryInfo(v.country).name[lang])}</p>
            <h2>${esc(v.name)} ${esc(v.surname)}</h2>
            <p class="summary-sub">${esc(sum ? t('summary.score', { score: num(sum.score, lang) }) : '')}</p>
          </div>
          <span class="age-stamp age-stamp-sm" aria-hidden="true"><span class="age-num">${v.age}</span><span class="age-unit">${esc(t('game.age', { n: '' }).trim())}</span></span>
        </div>
        <dl class="summary-facts">
          <div><dt>${esc(t('summary.cause'))}</dt><dd>${esc(t('cause.' + (v.death?.cause ?? 'unknown')))}</dd></div>
          <div><dt>${esc(t('summary.netWorth'))}</dt><dd>${esc(money(v.net_worth, v.country))}</dd></div>
          <div><dt>${esc(t('summary.profession'))}</dt><dd>${esc(jobTitle(v) || t('summary.noJob'))}</dd></div>
          <div><dt>${esc(t('summary.children'))}</dt><dd>${sum ? sum.children : 0}</dd></div>
        </dl>
        ${v.challenge
          ? `<p class="note ${done ? 'note-good' : 'note-warn'}">${icon(done ? 'trophy' : 'badge', 18)} ${esc(t(done ? 'summary.challengeDone' : 'summary.challengeFail', { name: t('challenge.' + v.challenge + '.name') }))}</p>`
          : ''}
        ${v.daily ? `<p class="note note-accent">${icon('clock', 18)} ${esc(t('summary.dailySaved'))}</p>` : ''}

        <h3 class="ribbons-title">${icon('medal', 18)} ${esc(t('summary.ribbons'))}</h3>
        ${fresh.length === 0
          ? `<p class="empty">${esc(t('summary.noRibbons'))}</p>`
          : `<ul class="ribbon-grid">${fresh
              .map(
                (r) => `<li class="ribbon-card is-unlocked" title="${esc(r.desc[lang])}">
                  <span class="ribbon-ic">${icon(r.icon, 20)}</span>
                  <span class="ribbon-name">${esc(r.name[lang])}</span>
                  <span class="ribbon-desc">${esc(r.desc[lang])}</span>
                </li>`,
              )
              .join('')}</ul>`}
      </section>

      <section class="card share-card" aria-labelledby="shareTitle">
        <h3 id="shareTitle">${icon('sparkle', 18)} ${esc(t('summary.share'))}</h3>
        <canvas id="shareCanvas" class="share-canvas" width="1080" height="1350" role="img" aria-label="${esc(t('summary.cardAlt', { name: v.name }))}" data-ribbons="${esc(ribbonIdsForCard.join(','))}"></canvas>
        <div class="btn-row share-actions">
          <button type="button" class="btn btn-primary" data-act="download-card">${icon('download', 18)}<span>${esc(t('summary.download'))}</span></button>
          <button type="button" class="btn btn-soft" data-act="share-card">${icon('upload', 18)}<span>${esc(t('summary.share'))}</span></button>
        </div>
      </section>

      <section class="summary-actions">
        ${children.length > 0
          ? `<div class="legacy-block">
              <h3>${icon('users', 18)} ${esc(t('summary.legacy'))}</h3>
              <p class="panel-foot">${esc(t('summary.selectChild'))}</p>
              <div class="btn-row">
                ${children.map((c) => `<button type="button" class="btn btn-accent" data-act="legacy" data-id="${c.id}">${icon('heart', 18)}<span>${esc(c.name)}</span></button>`).join('')}
              </div>
            </div>`
          : ''}
        <div class="btn-row">
          <button type="button" class="btn btn-primary btn-lg" data-act="new-life">${icon('play', 20)}<span>${esc(t('summary.newLife'))}</span></button>
          <button type="button" class="btn btn-ghost btn-lg" data-act="go" data-route="home">${icon('home', 18)}<span>${esc(t('summary.home'))}</span></button>
        </div>
      </section>
    </main>
  </div>`;
}

export function renderChallenges(s: AppState): string {
  return `<div class="page">
    ${topbar(t('challenges.title'), t('challenges.subtitle'))}
    <main id="main" class="narrow-main">
      <ul class="challenge-list">
        ${CHALLENGES.map((c) => {
          const st = s.meta.challenges[c.id];
          return `<li class="card challenge-card ${st?.done ? 'is-done' : ''}">
            <span class="challenge-ic">${icon(c.icon, 26)}</span>
            <div class="challenge-copy">
              <h2>${esc(t('challenge.' + c.id + '.name'))} ${st?.done ? `<span class="chip chip-good">${icon('check', 14)} ${esc(t('challenges.done'))}</span>` : ''}</h2>
              <p>${esc(t('challenge.' + c.id + '.desc'))}</p>
              <p class="challenge-goal"><strong>${esc(t('challenges.goal'))}:</strong> ${esc(t('challenge.' + c.id + '.goal'))}</p>
              ${st && st.best > 0 ? `<p class="panel-foot">${esc(t('challenges.best', { score: st.best }))}</p>` : ''}
            </div>
            <button type="button" class="btn btn-soft" data-act="start-challenge" data-id="${c.id}">${icon('play', 18)}<span>${esc(st ? t('challenges.try') : t('challenges.play'))}</span></button>
          </li>`;
        }).join('')}
      </ul>
    </main>
  </div>`;
}

export function renderRibbons(s: AppState): string {
  const lang = getLang();
  const owned = new Set(s.meta.ribbons);
  return `<div class="page">
    ${topbar(t('ribbons.title'), t('ribbons.subtitle'))}
    <main id="main" class="narrow-main">
      <p class="ribbon-progress card">${icon('medal', 18)} <strong>${esc(t('ribbons.progress', { done: RIBBONS.filter((r) => owned.has(r.id)).length, total: RIBBONS.length }))}</strong></p>
      <ul class="ribbon-grid ribbon-grid-all">
        ${RIBBONS.map((r) => {
          const on = owned.has(r.id);
          return `<li class="ribbon-card ${on ? 'is-unlocked' : 'is-locked'}" title="${esc(r.desc[lang])}">
            <span class="ribbon-ic">${icon(on ? r.icon : 'lock', 20)}</span>
            <span class="ribbon-name">${esc(r.name[lang])}</span>
            <span class="ribbon-desc">${esc(on ? r.desc[lang] : t('ribbons.locked'))}</span>
          </li>`;
        }).join('')}
      </ul>
    </main>
  </div>`;
}

export function renderSettings(s: AppState): string {
  const st = s.settings;
  const lang = getLang();
  const seg = (key: string, value: string, label: string, current: boolean) =>
    `<button type="button" class="seg-btn" data-act="set-setting" data-key="${key}" data-v="${value}" aria-pressed="${current}">${esc(label)}</button>`;
  const toggle = (key: 'contrast' | 'sound' | 'haptics', label: string, desc: string) => `<div class="setting-row">
      <div><p class="setting-label">${esc(label)}</p><p class="panel-foot">${esc(desc)}</p></div>
      <div class="seg" role="group" aria-label="${esc(label)}">
        <button type="button" class="seg-btn" data-act="toggle-setting" data-key="${key}" aria-pressed="${st[key]}">${esc(t('settings.on'))}</button>
        <button type="button" class="seg-btn" data-act="toggle-setting" data-key="${key}" aria-pressed="${!st[key]}">${esc(t('settings.off'))}</button>
      </div>
    </div>`;
  return `<div class="page">
    ${topbar(t('settings.title'), t('settings.subtitle'))}
    <main id="main" class="narrow-main settings-main">
      <section class="card settings-card">
        <h2>${icon('palette', 18)} ${esc(t('settings.appearance'))}</h2>
        <div class="setting-row">
          <div><p class="setting-label">${esc(t('settings.theme'))}</p></div>
          <div class="seg" role="group" aria-label="${esc(t('settings.theme'))}">${seg('theme', 'light', t('settings.theme.light'), st.theme === 'light')}${seg('theme', 'dark', t('settings.theme.dark'), st.theme === 'dark')}</div>
        </div>
        <div class="setting-row">
          <div><p class="setting-label">${esc(t('settings.language'))}</p></div>
          <div class="seg" role="group" aria-label="${esc(t('settings.language'))}">${seg('lang', 'es', t('settings.lang.es'), st.lang === 'es')}${seg('lang', 'en', t('settings.lang.en'), st.lang === 'en')}</div>
        </div>
        <div class="setting-row">
          <div><p class="setting-label">${esc(t('settings.textSize'))}</p></div>
          <div class="seg seg-wrap" role="group" aria-label="${esc(t('settings.textSize'))}">${seg('textSize', '0', t('settings.text.normal'), st.textSize === 0)}${seg('textSize', '1', t('settings.text.large'), st.textSize === 1)}${seg('textSize', '2', t('settings.text.xl'), st.textSize === 2)}</div>
        </div>
        ${toggle('contrast', t('settings.contrast'), t('settings.contrast.desc'))}
        ${toggle('sound', t('settings.sound'), t('settings.sound.desc'))}
        ${toggle('haptics', t('settings.haptics'), t('settings.haptics.desc'))}
      </section>

      <section class="card settings-card">
        <h2>${icon('wallet', 18)} ${esc(t('settings.data'))}</h2>
        <p class="panel-foot">${esc(t('settings.export.desc'))}</p>
        <div class="btn-row">
          <button type="button" class="btn btn-soft" data-act="export">${icon('download', 18)}<span>${esc(t('settings.export'))}</span></button>
          <button type="button" class="btn btn-soft" data-act="import">${icon('upload', 18)}<span>${esc(t('settings.import'))}</span></button>
          <input type="file" id="importFile" accept="application/json,.json" class="sr-only" tabindex="-1" aria-hidden="true" />
        </div>
        <p class="panel-foot">${esc(t('settings.import.desc'))}</p>
      </section>

      <section class="card settings-card">
        <h2>${icon('sparkle', 18)} ${esc(t('settings.about'))}</h2>
        <p class="about-text">${esc(t('settings.aboutText'))}</p>
        <p class="panel-foot">${esc(t('settings.version', { v: '0.7.0' }))} · ${esc(t('ribbons.progress', { done: s.meta.ribbons.length, total: RIBBONS.length }))} · ${lang === 'es' ? 'Eventos' : 'Events'}: ${EVENTS.length}</p>
      </section>
    </main>
  </div>`;
}

export function renderApp(s: AppState): string {
  let html = '';
  switch (s.route) {
    case 'home':
      html = renderHome(s);
      break;
    case 'create':
      html = renderCreate(s);
      break;
    case 'game':
      html = s.view ? renderGame(s) : renderHome(s);
      break;
    case 'summary':
      html = s.view ? renderSummary(s) : renderHome(s);
      break;
    case 'challenges':
      html = renderChallenges(s);
      break;
    case 'ribbons':
      html = renderRibbons(s);
      break;
    case 'settings':
      html = renderSettings(s);
      break;
  }
  const overlay = renderSavesOverlay(s);
  if (!overlay) return html;
  return `<div inert aria-hidden="true">${html}</div>${overlay}`;
}

export { ACTIVITIES };
