//! Calibración de balance: simula 1000 vidas con semillas distintas y saca
//! la distribución de patrimonio, edad de muerte y profesiones en Markdown.
//!
//! Uso: cargo run --release --manifest-path crates/engine/Cargo.toml --example calibrate

use std::fs;
use std::path::PathBuf;
use vidasim_engine::data::{country as country_def, program, CAREERS, PROGRAMS};
use vidasim_engine::events::{parse_events, EventDef};
use vidasim_engine::game::{Game, NewOpts, Person};
use vidasim_engine::rng::Rng;

const LIVES: usize = 1000;

/// Mejor respuesta de cada pregunta de entrevista (tabla QUESTION_SCORES de data.rs).
const BEST: [u8; 5] = [0, 1, 1, 0, 2];

fn load_events() -> Vec<EventDef> {
    let dir = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../content/events");
    let mut files: Vec<PathBuf> = fs::read_dir(&dir)
        .expect("content/events debe existir")
        .filter_map(|e| e.ok().map(|e| e.path()))
        .filter(|p| p.extension().map(|x| x == "json").unwrap_or(false))
        .collect();
    files.sort();
    let mut all = Vec::new();
    for f in files {
        let txt = fs::read_to_string(&f).unwrap();
        let mut evs = parse_events(&txt).unwrap_or_else(|e| panic!("{}: {e}", f.display()));
        all.append(&mut evs);
    }
    all
}

#[derive(Clone, Copy, PartialEq)]
enum Cohort {
    Passive,
    Worker,
    Student,
    Indebted,
}

impl Cohort {
    fn label(self) -> &'static str {
        match self {
            Cohort::Passive => "pasiva",
            Cohort::Worker => "trabajadora",
            Cohort::Student => "estudiosa",
            Cohort::Indebted => "endeudada",
        }
    }
}

struct LifeResult {
    cohort: Cohort,
    net_worth: i64,
    debt: i64,
    debt_cap: i64,
    age: u8,
    cause: String,
    career: Option<String>,
    decisions: usize,
    warned: bool,
    capped: bool,
}

/// Responde una entrevista en curso con las mejores respuestas.
fn do_interview(g: &mut Game) -> bool {
    let Some(iv) = g.s.interview.clone() else {
        return false;
    };
    let answers: Vec<u8> = iv.questions.iter().map(|q| BEST[*q as usize]).collect();
    g.answer_interview(&answers).unwrap_or(false)
}

fn accessible(g: &Game, i: usize, program_id: Option<&str>) -> bool {
    let c = &CAREERS[i];
    if g.s.edu_level < c.req_edu {
        return false;
    }
    if let Some(prog) = c.req_program {
        if !g.s.flags.contains(&format!("grad_{prog}")) {
            return false;
        }
    }
    match program_id {
        Some(pid) => c.req_program == Some(pid),
        None => true,
    }
}

/// Elige una profesión objetivo una sola vez y lo intenta cada año hasta entrar.
fn try_hire(g: &mut Game, chooser: &mut Rng, target: &mut Option<usize>, program_id: Option<&str>) -> bool {
    if target.is_none() {
        let candidates: Vec<usize> = (0..CAREERS.len()).filter(|i| accessible(g, *i, program_id)).collect();
        if candidates.is_empty() {
            return false;
        }
        *target = Some(candidates[(chooser.next_u64() % candidates.len() as u64) as usize]);
    }
    let idx = target.unwrap();
    let career_id = CAREERS[idx].id;
    if g.start_interview(career_id).is_ok() {
        return do_interview(g);
    }
    false
}

fn play(seed: &str, cohort: Cohort, events: &[EventDef]) -> LifeResult {
    let mut g = Game::new(seed, &NewOpts::default());
    let country = g.s.country.clone();
    let mut chooser = Rng::from_label(&format!("{seed}-decisiones"));
    let mut decisions = 0usize;
    let mut graduated: Option<String> = None;
    let mut target: Option<usize> = None;
    let mut children_added = false;
    let cap = (4000.0f64 * 10.0 * country_def(&country).cost).round() as i64;

    let mut guard = 0;
    while g.s.alive && guard < 130 {
        guard += 1;
        if g.s.can_play_events() {
            g.tick(events).unwrap();
        }
        let mut inner = 0;
        while g.s.alive && (!g.s.pending.is_empty() || g.s.interview.is_some()) && inner < 30 {
            inner += 1;
            if g.s.interview.is_some() {
                do_interview(&mut g);
            } else if !g.s.pending.is_empty() {
                let ev_id = g.s.pending[0].event_id.clone();
                let n = events.iter().find(|e| e.id == ev_id).map(|e| e.options.len()).unwrap_or(1);
                let pick = (chooser.next_u64() % n.max(1) as u64) as usize;
                g.choose(pick, events).unwrap();
                decisions += 1;
            }
        }
        if !g.s.alive {
            break;
        }
        let age = g.s.age;
        if cohort == Cohort::Indebted && age == 25 && !children_added {
            children_added = true;
            for (i, name) in ["Hijo A", "Hija B"].iter().enumerate() {
                g.s.people.push(Person {
                    id: 901 + i as u32,
                    name: name.to_string(),
                    kind: "child".into(),
                    role: String::new(),
                    age: 0,
                    relation: 80,
                    traits: vec!["kind".into()],
                    alive: true,
                    action_year: None,
                });
            }
        }
        match cohort {
            Cohort::Passive | Cohort::Indebted => {}
            Cohort::Worker => {
                if age >= 18 && g.s.job.is_none() && g.s.enroll.is_none() && g.s.jail_years == 0 {
                    try_hire(&mut g, &mut chooser, &mut target, None);
                }
            }
            Cohort::Student => {
                if age >= 18 && g.s.enroll.is_none() && g.s.job.is_none() && g.s.jail_years == 0 {
                    if let Some(pid) = &graduated {
                        let pid = pid.clone();
                        try_hire(&mut g, &mut chooser, &mut target, Some(pid.as_str()));
                        if target.is_none() {
                            // Titulación sin profesión propia (por ejemplo, Artes): prueba otra.
                            try_hire(&mut g, &mut chooser, &mut target, None);
                        }
                    } else {
                        let options: Vec<&str> = PROGRAMS
                            .iter()
                            .filter(|p| {
                                p.id != "doctorate"
                                    && p.level >= 4
                                    && g.s.edu_level >= p.req_edu
                                    && g.s.intelligence >= p.req_int
                                    && g.s.health >= p.req_health
                                    && age >= 17
                            })
                            .map(|p| p.id)
                            .collect();
                        if !options.is_empty() {
                            let pid = options[(chooser.next_u64() % options.len() as u64) as usize];
                            g.enroll(pid).ok();
                        }
                    }
                }
                if graduated.is_none() {
                    if let Some(f) = g.s.flags.iter().find_map(|f| f.strip_prefix("grad_").map(|s| s.to_string())) {
                        if program(&f).map(|p| p.level >= 4).unwrap_or(false) {
                            graduated = Some(f);
                        }
                    }
                }
            }
        }
    }
    let viewed = g.view();
    let warned = g.s.diary.iter().any(|d| d.msg.as_deref() == Some("debt_warning"));
    let capped = g.s.diary.iter().any(|d| d.msg.as_deref() == Some("debt_capped"));
    let career = g
        .s
        .summary
        .as_ref()
        .and_then(|s| s.career.clone())
        .or_else(|| g.s.flags.iter().find_map(|f| f.strip_prefix("job_").map(|s| s.to_string())));
    let cause = g.s.death.as_ref().map(|d| d.cause.clone()).unwrap_or_default();
    let nw = viewed["net_worth"].as_i64().unwrap_or(0);
    let debt = viewed["assets"]["debt"].as_i64().unwrap_or(0);
    LifeResult {
        cohort,
        net_worth: nw,
        debt,
        debt_cap: cap,
        age: g.s.age,
        cause,
        career,
        decisions,
        warned,
        capped,
    }
}

fn pct(sorted: &[i64], p: f64) -> i64 {
    if sorted.is_empty() {
        return 0;
    }
    let idx = ((sorted.len() - 1) as f64 * p).round() as usize;
    sorted[idx.min(sorted.len() - 1)]
}

fn fmt_money(v: i64) -> String {
    let sign = if v < 0 { "-" } else { "" };
    let a = v.abs();
    let s = a.to_string();
    let mut out = String::new();
    for (i, ch) in s.chars().enumerate() {
        if i > 0 && (s.len() - i) % 3 == 0 {
            out.push('.');
        }
        out.push(ch);
    }
    format!("{sign}{out}")
}

fn main() {
    let events = load_events();
    let cohorts = [Cohort::Passive, Cohort::Worker, Cohort::Student, Cohort::Indebted];
    let mut results: Vec<LifeResult> = Vec::with_capacity(LIVES);
    for i in 0..LIVES {
        let cohort = cohorts[i % cohorts.len()];
        let seed = format!("calib-{i:04}");
        results.push(play(&seed, cohort, &events));
    }

    let mut md = String::new();
    md.push_str("# Calibración de vidasim\n\n");
    md.push_str("Generado con `cargo run --release --manifest-path crates/engine/Cargo.toml --example calibrate` el 28 de diciembre de 2026.\n\n");
    md.push_str(&format!(
        "{} vidas con semillas `calib-0000` … `calib-0999`, país y familia al azar (los mismos pesos que la interfaz). Las decisiones de evento se eligen al azar con la semilla de cada vida. Cuatro políticas, 250 vidas cada una:\n\n",
        LIVES
    ));
    md.push_str("- **Pasiva**: no estudia, no trabaja, no hace actividades ni compra nada. Solo cumple años y decide en los eventos.\n");
    md.push_str("- **Trabajadora**: desde los 18 elige una profesión sin titulación obligatoria y lo intenta cada año hasta entrar. Responde con las mejores respuestas. Si la contratan, se queda en ese puesto.\n");
    md.push_str("- **Estudiosa**: desde los 18 se matricula en un grado o máster que cumpla sus requisitos, y al terminar elige una profesión de su titulación y lo intenta cada año. Responde con las mejores respuestas.\n");
    md.push_str("- **Endeudada**: como la pasiva, pero a los 25 años tiene dos hijos y deja de trabajar. Sirve para ver el aviso previo y el tope de la deuda.\n\n");
    md.push_str("Todas las cifras de dinero están en la moneda local del país de cada vida.\n\n");

    // Patrimonio
    md.push_str("## Patrimonio al morir\n\n");
    md.push_str("| Grupo | n | p10 | Mediana | p90 | Mínimo | Máximo | En negativo | Mediana de deuda |\n| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |\n");
    let mut groups: Vec<(&str, Vec<&LifeResult>)> = vec![("Todas", results.iter().collect())];
    for c in cohorts {
        groups.push((c.label(), results.iter().filter(|r| r.cohort == c).collect()));
    }
    for (name, list) in &groups {
        let mut nws: Vec<i64> = list.iter().map(|r| r.net_worth).collect();
        nws.sort();
        let mut debts: Vec<i64> = list.iter().map(|r| r.debt).collect();
        debts.sort();
        let neg = nws.iter().filter(|x| **x < 0).count();
        md.push_str(&format!(
            "| {} | {} | {} | {} | {} | {} | {} | {} | {} |\n",
            name,
            list.len(),
            fmt_money(pct(&nws, 0.10)),
            fmt_money(pct(&nws, 0.50)),
            fmt_money(pct(&nws, 0.90)),
            fmt_money(*nws.first().unwrap_or(&0)),
            fmt_money(*nws.last().unwrap_or(&0)),
            neg,
            fmt_money(pct(&debts, 0.50)),
        ));
    }
    md.push('\n');

    // Deuda y tope
    md.push_str("## Deuda y tope\n\n");
    md.push_str("El tope de deuda es 4.000 puntos (40.000 en un país de coste 1,0; se escala con el coste de cada país). El aviso previo salta al 60 % del tope.\n\n");
    md.push_str("| Grupo | Con aviso previo | Con tope alcanzado | Deuda máxima observada | Tope teórico (coste 1,0) |\n| --- | ---: | ---: | ---: | ---: |\n");
    for (name, list) in &groups {
        let warned = list.iter().filter(|r| r.warned).count();
        let capped = list.iter().filter(|r| r.capped).count();
        let max_debt = list.iter().map(|r| r.debt).max().unwrap_or(0);
        let max_ratio = list
            .iter()
            .filter(|r| r.debt_cap > 0)
            .map(|r| r.debt as f64 / r.debt_cap as f64)
            .fold(0.0_f64, f64::max);
        md.push_str(&format!(
            "| {} | {} | {} | {} ({:.0} % del tope del país) | 40.000 |\n",
            name,
            warned,
            capped,
            fmt_money(max_debt),
            max_ratio * 100.0
        ));
    }
    md.push('\n');

    // Edad de muerte
    md.push_str("## Edad de muerte\n\n");
    md.push_str("| Grupo | Media | Mediana | p10 | p90 | Mínimo | Máximo |\n| --- | ---: | ---: | ---: | ---: | ---: | ---: |\n");
    for (name, list) in &groups {
        let mut ages: Vec<i64> = list.iter().map(|r| r.age as i64).collect();
        ages.sort();
        let mean = ages.iter().sum::<i64>() as f64 / ages.len().max(1) as f64;
        md.push_str(&format!(
            "| {} | {:.1} | {} | {} | {} | {} | {} |\n",
            name,
            mean,
            pct(&ages, 0.5),
            pct(&ages, 0.10),
            pct(&ages, 0.90),
            ages.first().copied().unwrap_or(0),
            ages.last().copied().unwrap_or(0),
        ));
    }
    md.push_str("\nDistribución por tramos de edad (todas las vidas):\n\n");
    let buckets = [("<18", 0u8, 17u8), ("18-39", 18, 39), ("40-64", 40, 64), ("65-79", 65, 79), ("80-89", 80, 89), ("90+", 90, 130)];
    md.push_str("| Tramo | Vidas | % |\n| --- | ---: | ---: |\n");
    for (label, lo, hi) in buckets {
        let n = results.iter().filter(|r| r.age >= lo && r.age <= hi).count();
        md.push_str(&format!("| {} | {} | {:.1} % |\n", label, n, n as f64 * 100.0 / results.len() as f64));
    }
    md.push('\n');

    // Causas
    md.push_str("## Causas de muerte (todas las vidas)\n\n| Causa | Vidas |\n| --- | ---: |\n");
    let mut causes: std::collections::BTreeMap<String, usize> = std::collections::BTreeMap::new();
    for r in &results {
        *causes.entry(r.cause.clone()).or_insert(0) += 1;
    }
    let mut cause_list: Vec<(&String, &usize)> = causes.iter().collect();
    cause_list.sort_by(|a, b| b.1.cmp(a.1));
    for (cause, n) in cause_list {
        md.push_str(&format!("| {} | {} |\n", cause, n));
    }
    md.push('\n');

    // Profesiones
    md.push_str("## Última profesión al morir\n\n");
    md.push_str("Se cuenta la profesión del resumen de vida (la última que tuvo, aunque ya estuviera jubilado).\n\n");
    md.push_str("| Profesión | Pasiva | Trabajadora | Estudiosa | Endeudada | Total |\n| --- | ---: | ---: | ---: | ---: | ---: |\n");
    let mut careers_count: std::collections::BTreeMap<String, [usize; 4]> = std::collections::BTreeMap::new();
    for r in &results {
        let key = r.career.clone().unwrap_or_else(|| "(sin profesión)".into());
        let entry = careers_count.entry(key).or_insert([0; 4]);
        let ci = match r.cohort {
            Cohort::Passive => 0,
            Cohort::Worker => 1,
            Cohort::Student => 2,
            Cohort::Indebted => 3,
        };
        entry[ci] += 1;
    }
    let mut career_list: Vec<(&String, &[usize; 4])> = careers_count.iter().collect();
    career_list.sort_by(|a, b| {
        let ta: usize = a.1.iter().sum();
        let tb: usize = b.1.iter().sum();
        tb.cmp(&ta)
    });
    for (name, counts) in career_list {
        let total: usize = counts.iter().sum();
        md.push_str(&format!(
            "| {} | {} | {} | {} | {} | {} |\n",
            name, counts[0], counts[1], counts[2], counts[3], total
        ));
    }
    md.push('\n');

    // Decisiones
    let total_decisions: usize = results.iter().map(|r| r.decisions).sum();
    md.push_str("## Decisiones por vida\n\n");
    md.push_str(&format!(
        "Media de eventos resueltos por vida: **{:.1}** (con los {} eventos actuales).\n",
        total_decisions as f64 / results.len() as f64,
        events.len()
    ));

    print!("{md}");
}
