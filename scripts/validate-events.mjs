#!/usr/bin/env node
// Valida los paquetes de eventos de vidasim.
// Uso: node scripts/validate-events.mjs content/events/pack1.json
//      node scripts/validate-events.mjs --all
import { readFileSync, readdirSync } from 'node:fs';
import { join, basename } from 'node:path';

export const STAGES = ['baby', 'child', 'school', 'teen', 'youth', 'adult', 'retired'];
export const RARITIES = ['common', 'rare', 'epic'];
export const TAGS = ['childhood', 'school', 'teen', 'university', 'work', 'family', 'health', 'money', 'law', 'fame', 'oldage', 'love', 'absurd', 'drama', 'humor'];
export const TARGETS = ['parent', 'sibling', 'friend', 'partner', 'spouse', 'child', 'any'];
export const FX_NUM = ['happiness', 'health', 'intelligence', 'appearance', 'reputation', 'fame', 'money', 'rel_all', 'death_risk', 'jail_years', 'addiction'];
export const FX_KEYS = [...FX_NUM, 'rel_kind', 'flags', 'unflags', 'ops', 'chain'];
export const REL_KINDS = ['parent', 'sibling', 'friend', 'partner', 'spouse', 'child', 'any'];
export const OPS = ['promotion', 'fired', 'marry', 'child', 'divorce', 'partner', 'rehab', 'beca_solicitar', 'beca_reclamar', 'beca_devolver'];
export const COND_NUM = [
  'happiness_min', 'happiness_max', 'health_min', 'health_max', 'intelligence_min', 'intelligence_max',
  'appearance_min', 'appearance_max', 'reputation_min', 'reputation_max', 'fame_min', 'fame_max',
  'money_min', 'money_max', 'edu_min', 'job_min_level', 'children_min', 'family_level_min', 'family_level_max',
  'age_min', 'age_max', 'beca_racha_min', 'beca_anios_min', 'beca_devolver_min', 'nota_min', 'nota_max',
];
export const COND_BOOL = ['job_none', 'job_any', 'married', 'has_partner', 'has_children', 'beca_activa', 'enrolled'];
export const COND_LISTS = ['beca_tipo', 'beca_motivo'];
export const BECA_TIPOS = ['bachillerato', 'fp', 'grado', 'master', 'doctorado'];
export const BECA_MOTIVOS = ['concedida', 'renta', 'nota', 'papeleo', 'perdida_notas', 'abandono', 'fin_etapa'];
export const COND_KEYS = [...COND_NUM, ...COND_BOOL, ...COND_LISTS, 'age', 'stage', 'country', 'career', 'flags', 'not_flags', 'chance'];

const LIMITS = {
  happiness: [-40, 40], health: [-50, 50], intelligence: [-25, 25], appearance: [-25, 25],
  reputation: [-30, 30], fame: [-30, 40], money: [-5000, 5000], rel_all: [-30, 30],
  death_risk: [0, 0.3], jail_years: [0, 5], addiction: [-40, 40],
};

const isInt = (v) => typeof v === 'number' && Number.isInteger(v);
const isStr = (v) => typeof v === 'string' && v.trim().length > 0;
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function checkLocale(value, where, errors) {
  if (!isObj(value)) { errors.push(`${where}: debe ser {es, en}`); return; }
  for (const lang of ['es', 'en']) {
    if (!isStr(value[lang])) errors.push(`${where}.${lang}: falta texto`);
    else if (value[lang].length > 420) errors.push(`${where}.${lang}: texto demasiado largo (${value[lang].length})`);
  }
  if (isStr(value.es) && /[¡]{2,}|[!]{2,}/.test(value.es)) errors.push(`${where}.es: signos de exclamación dobles`);
  if (isStr(value.en) && /!{2,}/.test(value.en)) errors.push(`${where}.en: signos de exclamación dobles`);
}

export function validatePack(pack, fileName = 'pack') {
  const errors = [];
  const ids = [];
  if (!isObj(pack)) return { errors: ['el archivo debe ser un objeto {schema, pack, events}'], ids };
  if (pack.schema !== 1) errors.push('schema debe ser 1');
  if (!isStr(pack.pack)) errors.push('falta pack (nombre del paquete)');
  if (!Array.isArray(pack.events)) { errors.push('events debe ser un array'); return { errors, ids }; }
  const ownIds = new Set(pack.events.filter((e) => isObj(e) && isStr(e.id)).map((e) => e.id));

  pack.events.forEach((ev, i) => {
    const where = `${fileName}[${i}]${isObj(ev) && isStr(ev.id) ? ' ' + ev.id : ''}`;
    if (!isObj(ev)) { errors.push(`${where}: no es un objeto`); return; }
    if (!isStr(ev.id)) errors.push(`${where}: falta id`);
    else {
      if (!/^[a-z0-9_]{4,40}$/.test(ev.id)) errors.push(`${where}: id inválido (minúsculas, números y _)`);
      ids.push(ev.id);
    }
    if (!Array.isArray(ev.stage) || ev.stage.length === 0) errors.push(`${where}: stage debe ser un array no vacío`);
    else for (const s of ev.stage) if (!STAGES.includes(s)) errors.push(`${where}: stage desconocido "${s}"`);
    if (!Array.isArray(ev.tags) || ev.tags.length === 0) errors.push(`${where}: tags debe ser un array no vacío`);
    else for (const t of ev.tags) if (!TAGS.includes(t)) errors.push(`${where}: tag desconocido "${t}"`);
    if (!RARITIES.includes(ev.rarity)) errors.push(`${where}: rarity inválida "${ev.rarity}"`);
    if (typeof ev.once !== 'boolean') errors.push(`${where}: once debe ser booleano`);
    if (ev.weight !== undefined && (!isInt(ev.weight) || ev.weight < 1 || ev.weight > 200)) errors.push(`${where}: weight debe ser entero 1..200`);
    if (ev.cooldown !== undefined && (!isInt(ev.cooldown) || ev.cooldown < 0 || ev.cooldown > 40)) errors.push(`${where}: cooldown debe ser entero 0..40`);
    if (ev.target !== undefined && !TARGETS.includes(ev.target)) errors.push(`${where}: target inválido "${ev.target}"`);
    checkLocale(ev.title, `${where}.title`, errors);
    checkLocale(ev.text, `${where}.text`, errors);
    if (isStr(ev.text?.es) && ev.text.es.length < 30) errors.push(`${where}.text.es: demasiado corto, escribe 1-3 frases`);

    if (ev.cond !== undefined) {
      if (!isObj(ev.cond)) errors.push(`${where}.cond: debe ser objeto`);
      else {
        for (const k of Object.keys(ev.cond)) {
          if (!COND_KEYS.includes(k)) { errors.push(`${where}.cond.${k}: clave no permitida`); continue; }
          const v = ev.cond[k];
          if (k === 'age') {
            if (!Array.isArray(v) || v.length !== 2 || !isInt(v[0]) || !isInt(v[1]) || v[0] < 0 || v[1] > 120 || v[0] > v[1]) errors.push(`${where}.cond.age: debe ser [min, max] enteros`);
          } else if (k === 'stage') {
            if (!Array.isArray(v) || v.some((s) => !STAGES.includes(s))) errors.push(`${where}.cond.stage: stages inválidos`);
          } else if (k === 'country') {
            if (!Array.isArray(v) || v.length === 0 || v.some((c) => typeof c !== 'string' || c.length !== 2)) errors.push(`${where}.cond.country: array de códigos de 2 letras`);
          } else if (k === 'career') {
            if (!Array.isArray(v) || v.length === 0 || v.some((c) => !isStr(c))) errors.push(`${where}.cond.career: array de ids de profesión`);
          } else if (k === 'beca_tipo' || k === 'beca_motivo') {
            const allowed = k === 'beca_tipo' ? BECA_TIPOS : BECA_MOTIVOS;
            if (!Array.isArray(v) || v.length === 0 || v.some((x) => !allowed.includes(x))) errors.push(`${where}.cond.${k}: valores válidos: ${allowed.join(', ')}`);
          } else if (k === 'flags' || k === 'not_flags') {
            if (!Array.isArray(v) || v.some((c) => !/^[a-z0-9_]{2,40}$/.test(c))) errors.push(`${where}.cond.${k}: flags inválidas`);
          } else if (k === 'chance') {
            if (typeof v !== 'number' || v <= 0 || v > 1) errors.push(`${where}.cond.chance: número en (0, 1]`);
          } else if (COND_BOOL.includes(k)) {
            if (typeof v !== 'boolean') errors.push(`${where}.cond.${k}: booleano`);
          } else if (!isInt(v)) errors.push(`${where}.cond.${k}: entero`);
        }
        if (Array.isArray(ev.cond.age) && Array.isArray(ev.stage)) {
          // aviso suave, no error
        }
      }
    }

    if (!Array.isArray(ev.options) || ev.options.length < 2 || ev.options.length > 4) {
      errors.push(`${where}: options debe tener de 2 a 4 opciones`);
    } else {
      let withFx = 0;
      ev.options.forEach((op, j) => {
        const ow = `${where}.options[${j}]`;
        if (!isObj(op)) { errors.push(`${ow}: no es objeto`); return; }
        checkLocale(op.label, `${ow}.label`, errors);
        if (isStr(op.label?.es) && op.label.es.length > 70) errors.push(`${ow}.label.es: demasiado larga (${op.label.es.length})`);
        if (!isObj(op.fx)) { errors.push(`${ow}.fx: falta objeto fx`); return; }
        if (Object.keys(op.fx).length > 0) withFx++;
        checkFx(op.fx, ow, errors, ownIds);
      });
      if (withFx === 0) errors.push(`${where}: ninguna opción tiene efectos`);
      // los ids de cadena deben existir
    }
  });
  return { errors, ids };
}

function checkFx(fx, where, errors, ownIds) {
  for (const [k, v] of Object.entries(fx)) {
    if (!FX_KEYS.includes(k)) { errors.push(`${where}.fx.${k}: clave no permitida`); continue; }
    if (FX_NUM.includes(k)) {
      if (typeof v !== 'number' || Number.isNaN(v)) { errors.push(`${where}.fx.${k}: debe ser número`); continue; }
      const [min, max] = LIMITS[k];
      if (v < min || v > max) errors.push(`${where}.fx.${k}: ${v} fuera de rango [${min}, ${max}]`);
      if (k !== 'death_risk' && k !== 'addiction' && k !== 'jail_years' && !isInt(v)) errors.push(`${where}.fx.${k}: debe ser entero`);
    } else if (k === 'rel_kind') {
      if (!isObj(v)) { errors.push(`${where}.fx.rel_kind: debe ser objeto`); continue; }
      for (const [rk, rv] of Object.entries(v)) {
        if (!REL_KINDS.includes(rk)) errors.push(`${where}.fx.rel_kind.${rk}: tipo inválido`);
        if (!isInt(rv) || rv < -40 || rv > 40) errors.push(`${where}.fx.rel_kind.${rk}: entero -40..40`);
      }
    } else if (k === 'flags' || k === 'unflags') {
      if (!Array.isArray(v) || v.some((f) => !/^[a-z0-9_]{2,40}$/.test(f))) errors.push(`${where}.fx.${k}: array de flags en minúsculas`);
      if (k === 'flags' && Array.isArray(v) && v.some((f) => !f.startsWith('p'))) errors.push(`${where}.fx.flags: usa prefijo de tu paquete (p1_..p6_)`);
    } else if (k === 'ops') {
      if (!Array.isArray(v) || v.some((o) => !OPS.includes(o))) errors.push(`${where}.fx.ops: solo ${OPS.join(', ')}`);
    } else if (k === 'chain') {
      if (!Array.isArray(v)) { errors.push(`${where}.fx.chain: debe ser array`); continue; }
      v.forEach((c, ci) => {
        if (!isObj(c) || !isStr(c.id) || typeof c.chance !== 'number' || c.chance <= 0 || c.chance > 1) errors.push(`${where}.fx.chain[${ci}]: {id, chance 0..1}`);
        else if (!ownIds.has(c.id)) errors.push(`${where}.fx.chain[${ci}]: el id "${c.id}" no existe en este paquete`);
      });
    }
  }
}

function main() {
  const args = process.argv.slice(2);
  const all = args.includes('--all');
  const dir = 'content/events';
  const files = all
    ? readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => join(dir, f))
    : args.filter((a) => !a.startsWith('--'));
  if (files.length === 0) { console.error('No hay archivos que validar'); process.exit(1); }
  let total = 0; let failed = 0; const seen = new Map(); const allIds = new Set();
  const packs = files.map((f) => ({ f, data: JSON.parse(readFileSync(f, 'utf8')) }));
  for (const { f, data } of packs) {
    const { errors, ids } = validatePack(data, basename(f));
    total += ids.length;
    for (const id of ids) {
      if (!allIds.has(id)) { /* primera vez */ }
      allIds.add(id);
      if (seen.has(id)) errors.push(`id duplicado "${id}" (también en ${seen.get(id)})`);
      else seen.set(id, basename(f));
    }
    if (errors.length) {
      failed++;
      console.error(`\n✗ ${basename(f)}: ${errors.length} errores`);
      for (const e of errors.slice(0, 40)) console.error('  - ' + e);
      if (errors.length > 40) console.error(`  … y ${errors.length - 40} más`);
    } else {
      console.log(`✓ ${basename(f)}: ${ids.length} eventos válidos`);
    }
  }
  // referencias de cadena entre paquetes
  for (const { f, data } of packs) {
    for (const ev of data.events ?? []) {
      for (const op of ev.options ?? []) {
        for (const c of op?.fx?.chain ?? []) {
          if (!allIds.has(c.id)) { console.error(`✗ ${basename(f)} ${ev.id}: cadena a id inexistente "${c.id}"`); failed++; }
        }
      }
    }
  }
  console.log(`\nTotal: ${total} eventos en ${files.length} paquetes${all ? ` (objetivo ≥ 400: ${total >= 400 ? 'OK' : 'FALTAN ' + (400 - total)})` : ''}`);
  process.exit(failed || (all && total < 400) ? 1 : 0);
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1].endsWith('validate-events.mjs')) main();
