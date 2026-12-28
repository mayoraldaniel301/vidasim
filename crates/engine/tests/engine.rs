use serde_json::Value;
use std::fs;
use std::path::PathBuf;
use vidasim_engine::data::{CAREERS, PROGRAMS};
use vidasim_engine::events::{parse_events, EventDef};
use vidasim_engine::game::{stage_for, Game, JobState, NewOpts, Person};

/// Objetivo de contenido de la Fase 2. Se sube por fases.
const MIN_EVENTS: usize = 423;

fn events_dir() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../content/events")
}

fn load_all_events() -> Vec<EventDef> {
    let mut all = Vec::new();
    let dir = events_dir();
    let mut files: Vec<PathBuf> = fs::read_dir(&dir)
        .expect("content/events debe existir")
        .filter_map(|e| e.ok().map(|e| e.path()))
        .filter(|p| p.extension().map(|x| x == "json").unwrap_or(false))
        .collect();
    files.sort();
    for f in files {
        let txt = fs::read_to_string(&f).unwrap();
        let mut evs = parse_events(&txt).unwrap_or_else(|e| panic!("{}: {e}", f.display()));
        all.append(&mut evs);
    }
    all
}

fn new_game(seed: &str) -> Game {
    Game::new(seed, &NewOpts::default())
}

/// Juega una vida entera eligiendo siempre una opción fija (o rotando).
fn play_life(seed: &str, events: &[EventDef], mode: usize) -> Game {
    let mut g = new_game(seed);
    let mut guard = 0;
    while g.s.alive && guard < 130 {
        guard += 1;
        if g.s.can_play_events() {
            g.tick(events).unwrap();
        }
        let mut inner = 0;
        while g.s.alive && !g.s.pending.is_empty() && inner < 20 {
            inner += 1;
            let n = events.iter().find(|e| e.id == g.s.pending[0].event_id).map(|e| e.options.len()).unwrap_or(1);
            let pick = match mode {
                0 => 0,
                1 => n.saturating_sub(1),
                _ => (g.s.age as usize + inner) % n.max(1),
            };
            g.choose(pick, events).unwrap();
        }
        if g.s.alive {
            // actividades y decisiones de vida ocasionales
            let _ = g.activity(if g.s.age % 2 == 0 { "meditate" } else { "leisure" });
        }
    }
    g
}

#[test]
fn event_packs_are_valid_and_numerous() {
    let events = load_all_events();
    assert!(
        events.len() >= MIN_EVENTS,
        "hay {} eventos y el objetivo de la fase es {MIN_EVENTS}",
        events.len()
    );
    let mut ids = std::collections::HashSet::new();
    let stages = ["baby", "child", "school", "teen", "youth", "adult", "retired"];
    let rarities = ["common", "rare", "epic"];
    let fx_num = [
        "happiness", "health", "intelligence", "appearance", "reputation", "fame", "money", "rel_all",
        "death_risk", "jail_years", "addiction",
    ];
    let fx_keys = ["rel_kind", "flags", "unflags", "ops", "chain"];
    let ops = [
        "promotion", "fired", "marry", "child", "divorce", "partner", "rehab",
        "beca_solicitar", "beca_reclamar", "beca_devolver",
    ];
    let cond_keys = [
        "age", "stage", "country", "chance", "happiness_min", "happiness_max", "health_min", "health_max",
        "intelligence_min", "intelligence_max", "appearance_min", "appearance_max", "reputation_min",
        "reputation_max", "fame_min", "fame_max", "money_min", "money_max", "edu_min", "job_min_level",
        "children_min", "family_level_min", "family_level_max", "job_none", "job_any", "married",
        "has_partner", "has_children", "career", "flags", "not_flags",
        "beca_activa", "beca_tipo", "beca_motivo", "beca_racha_min", "beca_anios_min", "beca_devolver_min",
        "nota_min", "nota_max", "enrolled",
    ];
    for ev in &events {
        assert!(ids.insert(ev.id.clone()), "id duplicado: {}", ev.id);
        assert!(ev.options.len() >= 2 && ev.options.len() <= 4, "{}: opciones {}", ev.id, ev.options.len());
        assert!(!ev.title.es.trim().is_empty() && !ev.title.en.trim().is_empty(), "{}: título sin traducir", ev.id);
        assert!(!ev.text.es.trim().is_empty() && !ev.text.en.trim().is_empty(), "{}: texto sin traducir", ev.id);
        assert!(!ev.stage.is_empty() && ev.stage.iter().all(|s| stages.contains(&s.as_str())), "{}: etapa inválida", ev.id);
        assert!(rarities.contains(&ev.rarity.as_str()), "{}: rareza inválida", ev.id);
        for op in &ev.options {
            assert!(!op.label.es.trim().is_empty() && !op.label.en.trim().is_empty(), "{}: opción sin traducir", ev.id);
            let fx = serde_json::to_value(&op.fx).unwrap();
            let obj = fx.as_object().unwrap();
            for (k, v) in obj {
                let nonzero = match v {
                    Value::Number(n) => n.as_f64().unwrap_or(0.0) != 0.0,
                    Value::Array(a) => !a.is_empty(),
                    Value::Object(o) => !o.is_empty(),
                    _ => false,
                };
                if !nonzero {
                    continue;
                }
                assert!(fx_num.contains(&k.as_str()) || fx_keys.contains(&k.as_str()), "{}: efecto desconocido {k}", ev.id);
                if k == "ops" {
                    for o in v.as_array().unwrap() {
                        assert!(ops.contains(&o.as_str().unwrap()), "{}: op desconocida {o}", ev.id);
                    }
                }
                if k == "chain" {
                    for c in v.as_array().unwrap() {
                        let cid = c["id"].as_str().unwrap();
                        assert!(events.iter().any(|e| e.id == cid), "{}: cadena a {cid} inexistente", ev.id);
                    }
                }
                if k == "death_risk" {
                    let x = v.as_f64().unwrap();
                    assert!((0.0..=0.3).contains(&x), "{}: death_risk fuera de rango", ev.id);
                }
                if k == "money" {
                    let x = v.as_i64().unwrap();
                    assert!((-5000..=5000).contains(&x), "{}: money fuera de rango", ev.id);
                }
            }
        }
        if let Some(c) = &ev.cond {
            let cv = serde_json::to_value(c).unwrap();
            for k in cv.as_object().unwrap().keys() {
                assert!(cond_keys.contains(&k.as_str()), "{}: condición desconocida {k}", ev.id);
            }
        }
    }
    // al menos 400 eventos cuando el contenido esté completo
    if MIN_EVENTS > 0 {
        println!("Eventos cargados: {}", events.len());
    }
}

#[test]
fn same_seed_and_decisions_give_same_life() {
    let events = load_all_events();
    let a = play_life("determinismo-42", &events, 2);
    let b = play_life("determinismo-42", &events, 2);
    assert_eq!(a.save(), b.save(), "la misma semilla y las mismas decisiones deben dar la misma vida");
    assert!(!a.s.alive, "la vida de prueba debería terminar");
}

#[test]
fn different_seeds_give_different_lives() {
    let events = load_all_events();
    let a = play_life("semilla-a", &events, 2);
    let b = play_life("semilla-b", &events, 2);
    assert_ne!(a.save(), b.save());
}

#[test]
fn life_always_ends_before_120() {
    let events = load_all_events();
    for seed in ["fin-1", "fin-2", "fin-3", "fin-4", "fin-5"] {
        let g = play_life(seed, &events, 1);
        assert!(!g.s.alive, "la vida con semilla {seed} no terminó");
        assert!(g.s.age <= 120, "edad irreal: {}", g.s.age);
        let d = g.s.death.as_ref().expect("debe haber causa de muerte");
        assert!(!d.cause.is_empty());
        assert!(g.s.summary.is_some());
        let v = g.view();
        assert_eq!(v["alive"], false);
    }
}

#[test]
fn stats_stay_in_range() {
    let events = load_all_events();
    for seed in ["rango-1", "rango-2", "rango-3"] {
        let g = play_life(seed, &events, 2);
        let v = g.view();
        for key in ["happiness", "health", "intelligence", "appearance", "reputation", "fame"] {
            let x = v["stats"][key].as_i64().unwrap();
            assert!((0..=100).contains(&x), "{key} fuera de rango: {x}");
        }
    }
}

#[test]
fn new_game_matches_requested_setup() {
    let opts = NewOpts {
        name: Some("Prueba".into()),
        sex: Some("f".into()),
        country: Some("JP".into()),
        family_level: Some(3),
        challenge: None,
        daily: None,
    };
    let g = Game::new("setup-1", &opts);
    assert_eq!(g.s.name, "Prueba");
    assert_eq!(g.s.sex, "f");
    assert_eq!(g.s.country, "JP");
    assert_eq!(g.s.family_level, 3);
    assert_eq!(g.s.age, 0);
    assert!(g.s.alive);
    // la familia inicial existe y está viva
    assert!(g.s.people.iter().filter(|p| p.kind == "parent" && p.alive).count() == 2);
}

#[test]
fn save_and_load_roundtrip() {
    let events = load_all_events();
    let mut g = new_game("guardado-1");
    for _ in 0..12 {
        g.tick(&events).unwrap();
        while !g.s.pending.is_empty() && g.s.alive {
            g.choose(0, &events).unwrap();
        }
    }
    let saved = g.save();
    let loaded = Game::load(&saved).unwrap();
    assert_eq!(saved, loaded.save());
    assert_eq!(g.view().to_string(), loaded.view().to_string());
    // versión desconocida
    assert!(Game::load(r#"{"version":999,"state":{}}"#).is_err());
}

#[test]
fn activities_need_time_and_money() {
    let events = load_all_events();
    let mut g = new_game("actividades-1");
    for _ in 0..6 {
        g.tick(&events).unwrap();
        while !g.s.pending.is_empty() {
            g.choose(0, &events).unwrap();
        }
    }
    assert_eq!(g.s.age, 6);
    assert!(g.activity("night_out").is_err(), "un niño no sale de noche");
    assert!(g.activity("gym").is_err(), "un niño no va al gimnasio");
    g.activity("study").unwrap();
    g.activity("meditate").unwrap_err(); // a los 6 años no
    g.activity("leisure").unwrap_or(());
    // tras agotar las 2 acciones del año, la tercera falla
    let third = g.activity("study");
    assert!(third.is_err());
}

#[test]
fn study_and_work_path() {
    let events = load_all_events();
    // Partida adulta preparada: 18 años, secundaria hecha, listo para estudiar
    let mut g = new_game("estudios-1");
    g.s.age = 18;
    g.s.edu_level = 2;
    g.s.intelligence = 72;
    g.s.money = 500_000;
    g.enroll("computer_science").unwrap();
    assert!(g.s.enroll.is_some());
    assert!(g.enroll("law").is_err(), "no se puede estudiar dos cosas a la vez");
    let mut years = 0;
    while g.s.enroll.is_some() && years < 8 {
        years += 1;
        g.tick(&events).unwrap();
        while !g.s.pending.is_empty() && g.s.alive {
            g.choose(0, &events).unwrap();
        }
    }
    assert_eq!(g.s.edu_level, 4, "debe graduarse con nivel 4");
    assert!(g.s.flags.contains("grad_computer_science"));
    // entrevista de programador con las mejores respuestas
    let qs = g.start_interview("software_dev").unwrap();
    let best = [0u8, 1, 1, 0, 2];
    let answers: Vec<u8> = qs.iter().map(|q| best[*q as usize]).collect();
    let hired = g.answer_interview(&answers).unwrap();
    assert!(hired, "con buenas respuestas y nivel 4 debería entrar");
    assert_eq!(g.s.job.as_ref().unwrap().career, "software_dev");
    assert!(g.start_interview("doctor").is_err(), "sin medicina no se puede ser médico");
}

#[test]
fn death_and_legacy_keep_name_and_wealth() {
    let events = load_all_events();
    let dead = play_life("legado-1", &events, 0);
    assert!(!dead.s.alive);
    let mut v: Value = serde_json::from_str(&dead.save()).unwrap();
    // inyectamos un hijo vivo y algo de patrimonio
    v["state"]["people"].as_array_mut().unwrap().push(serde_json::json!({
        "id": 900, "name": "Heredero", "kind": "child", "role": "", "age": 25,
        "relation": 80, "traits": ["kind", "calm"], "alive": true, "action_year": null
    }));
    v["state"]["money"] = serde_json::json!(1_000_000);
    let mut g = Game::load(&v.to_string()).unwrap();
    assert!(g.view()["can_legacy"].as_bool().unwrap());
    let old_surname = g.s.surname.clone();
    let child = g.legacy(900).unwrap();
    assert_eq!(child.s.name, "Heredero");
    assert_eq!(child.s.surname, old_surname);
    assert_eq!(child.s.age, 0);
    assert!(child.s.alive);
    assert_eq!(child.s.generation, 2);
    assert!(child.s.money > 0, "debe heredar dinero");
    assert!(!child.s.flags.contains("x"));
}

#[test]
fn passive_life_keeps_debt_under_control() {
    let events = load_all_events();
    let opts = NewOpts {
        country: Some("ES".into()),
        family_level: Some(0),
        ..Default::default()
    };
    let mut g = Game::new("pasiva-deuda-1", &opts);
    let mut guard = 0;
    while g.s.alive && guard < 130 {
        guard += 1;
        if g.s.can_play_events() {
            g.tick(&events).unwrap();
        }
        while g.s.alive && !g.s.pending.is_empty() {
            g.choose(0, &events).unwrap();
        }
        assert!(g.s.debt <= 40_000, "la deuda de una vida pasiva supera el tope: {}", g.s.debt);
    }
    assert!(g.s.death.is_some(), "la vida pasiva debe terminar");
    let net = g.net_worth();
    assert!(net > -200_000, "patrimonio pasivo absurdo: {net}");
}

#[test]
fn debt_warns_first_then_freezes_at_cap() {
    let opts = NewOpts {
        country: Some("ES".into()),
        family_level: Some(0),
        ..Default::default()
    };
    let mut g = Game::new("deuda-tope-1", &opts);
    g.s.age = 30;
    g.s.edu_level = 2;
    // Dos hijos pequeños a cargo: los gastos superan a la ayuda pública.
    for (i, name) in ["Hijo A", "Hija B"].iter().enumerate() {
        g.s.people.push(Person {
            id: 901 + i as u32,
            name: name.to_string(),
            kind: "child".into(),
            role: String::new(),
            age: 2,
            relation: 80,
            traits: vec!["kind".into()],
            alive: true,
            action_year: None,
        });
    }
    let mut max_debt = 0i64;
    for _ in 0..30 {
        if !g.s.alive {
            break;
        }
        g.tick(&[]).unwrap();
        max_debt = max_debt.max(g.s.debt);
        assert!(g.s.debt <= 40_000, "la deuda supera el tope: {}", g.s.debt);
    }
    let msgs: Vec<String> = g
        .s
        .diary
        .iter()
        .filter_map(|d| d.msg.clone())
        .filter(|m| m == "in_debt" || m == "debt_warning" || m == "debt_capped")
        .collect();
    let warn_at = msgs.iter().position(|m| m == "debt_warning").expect("debe haber aviso previo");
    let cap_at = msgs.iter().position(|m| m == "debt_capped").expect("debe haber tope de deuda");
    assert!(warn_at < cap_at, "el aviso previo debe llegar antes que el tope: {msgs:?}");
    assert_eq!(max_debt, 40_000, "la deuda debe congelarse en el tope (máximo {max_debt})");
    assert_eq!(msgs.iter().filter(|m| *m == "debt_capped").count(), 1, "el tope se anuncia una sola vez");
    assert_eq!(msgs.iter().filter(|m| *m == "debt_warning").count(), 1, "el aviso se da una sola vez");
    assert_eq!(msgs.iter().filter(|m| *m == "in_debt").count(), 1, "la entrada en deuda se anuncia una sola vez");
}

fn fit(v: &mut i32, min: Option<i32>, max: Option<i32>, id: &str, name: &str) -> Result<(), String> {
    if let (Some(a), Some(b)) = (min, max) {
        if a > b {
            return Err(format!("{id}: {name}_min ({a}) mayor que {name}_max ({b})"));
        }
    }
    if let Some(a) = min {
        if *v < a {
            *v = a;
        }
    }
    if let Some(b) = max {
        if *v > b {
            *v = b;
        }
    }
    if let Some(a) = min {
        if *v < a {
            return Err(format!("{id}: no se puede cumplir {name}_min {a}"));
        }
    }
    if let Some(b) = max {
        if *v > b {
            return Err(format!("{id}: no se puede cumplir {name}_max {b}"));
        }
    }
    Ok(())
}

/// Construye una vida que cumple las condiciones de un evento. Si no existe
/// ninguna, devuelve el motivo. Sirve para probar que ningún evento es letra muerta.
fn state_for(ev: &EventDef) -> Result<Game, String> {
    let cond = ev.cond.clone().unwrap_or_default();
    let cc = cond.country.as_ref().and_then(|c| c.first()).cloned().unwrap_or_else(|| "ES".into());
    let [alo, ahi] = cond.age.unwrap_or([0, 120]);
    let retire_age = vidasim_engine::data::country(&cc).retire_age;
    let mut chosen: Option<(u8, bool)> = None;
    'outer: for age in 0u8..=105 {
        if age < alo || age > ahi {
            continue;
        }
        for retired in [false, true] {
            if retired && age < retire_age {
                continue;
            }
            if !retired && age >= retire_age {
                continue;
            }
            let st = stage_for(age, retired);
            if ev.stage.is_empty() || ev.stage.iter().any(|s| s == st) {
                chosen = Some((age, retired));
                break 'outer;
            }
        }
    }
    let (age, retired) = chosen.ok_or_else(|| format!("{}: la etapa {:?} y la edad {:?} no se solapan", ev.id, ev.stage, cond.age))?;
    if cond.country.as_ref().map(|c| c.len() > 1).unwrap_or(false) && cond.country.as_ref().unwrap().iter().any(|c| c != &cc) {
        // basta con que el evento valga en un país de la lista
    }
    let opts = NewOpts {
        country: Some(cc.clone()),
        ..Default::default()
    };
    let mut g = Game::new(&format!("reach-{}", ev.id), &opts);
    g.s.age = age;
    g.s.year = 2026 + age as i32;
    g.s.retired = retired;
    if retired {
        g.s.flags.insert("retired".into());
    }
    fit(&mut g.s.happiness, cond.happiness_min, cond.happiness_max, &ev.id, "happiness")?;
    fit(&mut g.s.health, cond.health_min, cond.health_max, &ev.id, "health")?;
    fit(&mut g.s.intelligence, cond.intelligence_min, cond.intelligence_max, &ev.id, "intelligence")?;
    fit(&mut g.s.appearance, cond.appearance_min, cond.appearance_max, &ev.id, "appearance")?;
    fit(&mut g.s.reputation, cond.reputation_min, cond.reputation_max, &ev.id, "reputation")?;
    fit(&mut g.s.fame, cond.fame_min, cond.fame_max, &ev.id, "fame")?;
    let mut fam = 2i32;
    fit(&mut fam, cond.family_level_min, cond.family_level_max, &ev.id, "family_level")?;
    g.s.family_level = fam.clamp(0, 4);
    if let Some(e) = cond.edu_min {
        g.s.edu_level = e;
    }
    let mut money = 0i64;
    if let Some(a) = cond.money_min {
        money = money.max(a as i64);
    }
    if let Some(b) = cond.money_max {
        if let Some(a) = cond.money_min {
            if a as i64 > b as i64 {
                return Err(format!("{}: money_min mayor que money_max", ev.id));
            }
        }
        money = money.min(b as i64);
    }
    g.s.money = money;

    let flags = cond.flags.clone().unwrap_or_default();
    let not_flags = cond.not_flags.clone().unwrap_or_default();
    for f in &flags {
        if not_flags.contains(f) {
            return Err(format!("{}: la bandera {f} está en flags y en not_flags", ev.id));
        }
        g.s.flags.insert(f.clone());
    }

    // trabajo
    if cond.job_none == Some(true) && (cond.job_any == Some(true) || cond.job_min_level.is_some() || cond.career.is_some()) {
        return Err(format!("{}: job_none choca con exigir un trabajo", ev.id));
    }
    if cond.job_any == Some(false) && (cond.career.is_some() || cond.job_min_level.is_some()) {
        return Err(format!("{}: job_any=false choca con exigir un trabajo", ev.id));
    }
    if cond.job_none != Some(true) && cond.job_any != Some(false) {
        let want = cond
            .career
            .as_ref()
            .and_then(|c| c.first().cloned())
            .or_else(|| cond.job_min_level.map(|_| "office_clerk".to_string()))
            .or_else(|| if cond.job_any == Some(true) { Some("office_clerk".to_string()) } else { None });
        if let Some(career_id) = want {
            if vidasim_engine::data::career(&career_id).is_none() {
                return Err(format!("{}: profesión desconocida {career_id}", ev.id));
            }
            let level = cond.job_min_level.unwrap_or(0);
            g.s.job = Some(JobState { career: career_id, level, years: 0, performance: 60 });
        }
    }

    // personas
    let base = 900u32;
    let mut next_id = base;
    let mut add_person = |g: &mut Game, kind: &str, role: &str, pid: u32| {
        g.s.people.push(Person {
            id: pid,
            name: format!("Persona {pid}"),
            kind: kind.to_string(),
            role: role.to_string(),
            age: 20,
            relation: 70,
            traits: vec!["kind".into()],
            alive: true,
            action_year: None,
        });
    };
    let mut ensure = |g: &mut Game, kind: &str, role: &str, want: bool| {
        if want {
            if !g.s.people.iter().any(|p| p.alive && p.kind == kind) {
                next_id += 1;
                add_person(g, kind, role, next_id);
            }
        } else {
            for p in g.s.people.iter_mut().filter(|p| p.kind == kind) {
                p.alive = false;
            }
        }
    };
    match ev.target.as_deref() {
        Some("parent") | None => {}
        Some("sibling") => ensure(&mut g, "sibling", "brother", true),
        Some("friend") => ensure(&mut g, "friend", "", true),
        Some("partner") => ensure(&mut g, "partner", "", true),
        Some("spouse") => ensure(&mut g, "spouse", "", true),
        Some("child") => ensure(&mut g, "child", "", true),
        Some("any") => {}
        Some(other) => return Err(format!("{}: target desconocido {other}", ev.id)),
    }
    if cond.married == Some(true) {
        ensure(&mut g, "spouse", "", true);
    } else if cond.married == Some(false) {
        ensure(&mut g, "spouse", "", false);
    }
    match cond.has_partner {
        Some(true) => {
            if !g.s.people.iter().any(|p| p.alive && (p.kind == "partner" || p.kind == "spouse")) {
                ensure(&mut g, "partner", "", true);
            }
        }
        Some(false) => {
            ensure(&mut g, "partner", "", false);
            ensure(&mut g, "spouse", "", false);
        }
        None => {}
    }
    // Beca MEC y expediente
    if cond.enrolled == Some(true) && g.s.enroll.is_none() {
        g.s.enroll = Some(vidasim_engine::game::EnrollState { program: "computer_science".into(), years_left: 2 });
    }
    if cond.enrolled == Some(false) {
        g.s.enroll = None;
    }
    let mut nota = 70i32;
    fit(&mut nota, cond.nota_min, cond.nota_max, &ev.id, "nota")?;
    if cond.nota_min.is_some() || cond.nota_max.is_some() {
        g.s.nota_media = nota;
    }
    if let Some(ts) = &cond.beca_tipo {
        g.s.beca.tipo = ts.first().cloned().unwrap_or_default();
    }
    if let Some(ms) = &cond.beca_motivo {
        g.s.beca.motivo = ms.first().cloned().unwrap_or_default();
    }
    if let Some(v) = cond.beca_activa {
        g.s.beca.activa = v;
        if v {
            if g.s.beca.tipo.is_empty() {
                g.s.beca.tipo = "grado".into();
            }
            if g.s.beca.cuantia == 0 {
                g.s.beca.cuantia = 4000;
            }
        }
    }
    if let Some(v) = cond.beca_racha_min {
        g.s.beca.racha = v;
    }
    if let Some(v) = cond.beca_anios_min {
        g.s.beca.anos = v;
    }
    if let Some(v) = cond.beca_devolver_min {
        g.s.beca.devolver = v;
    }
    let need_children = cond.children_min.unwrap_or(0).max(if cond.has_children == Some(true) { 1 } else { 0 });
    if cond.has_children == Some(false) && need_children > 0 {
        return Err(format!("{}: has_children=false choca con children_min", ev.id));
    }
    if cond.has_children == Some(false) {
        ensure(&mut g, "child", "", false);
    } else {
        let alive_children = g.s.people.iter().filter(|p| p.alive && p.kind == "child").count();
        let total_children = g.s.people.iter().filter(|p| p.kind == "child").count();
        for _ in alive_children..need_children {
            next_id += 1;
            add_person(&mut g, "child", "", next_id);
        }
        let _ = total_children;
    }
    Ok(g)
}

#[test]
fn every_event_is_eligible_in_a_satisfying_state() {
    let events = load_all_events();
    let mut producible: std::collections::HashSet<String> = [
        "started_school",
        "started_high_school",
        "finished_high_school",
        "retired",
        "been_jailed",
        "in_debt",
        "debt_warned",
        "debt_capped",
        "legacy",
        "beca_concedida",
        "beca_denegada",
        "beca_perdida",
        "beca_devolucion",
        "beca_devuelta",
        "beca_por_decimas",
        "beca_reclamada",
    ]
    .iter()
    .map(|s| s.to_string())
    .collect();
    for p in PROGRAMS {
        producible.insert(format!("grad_{}", p.id));
    }
    for c in CAREERS {
        producible.insert(format!("job_{}", c.id));
        for l in 0..=8 {
            producible.insert(format!("joblevel_{l}"));
        }
    }
    for ev in &events {
        for op in &ev.options {
            for f in &op.fx.flags {
                producible.insert(f.clone());
            }
        }
    }
    let mut bad: Vec<String> = Vec::new();
    for ev in &events {
        if let Some(c) = &ev.cond {
            for f in c.flags.clone().unwrap_or_default() {
                if !producible.contains(&f) {
                    bad.push(format!("{}: la bandera {f} no la produce ningún evento ni el motor", ev.id));
                }
            }
        }
        match state_for(ev) {
            Ok(g) => {
                if !g.event_eligible(ev) {
                    bad.push(format!("{}: el estado construido sigue sin cumplir las condiciones", ev.id));
                }
            }
            Err(e) => bad.push(e),
        }
    }
    assert!(bad.is_empty(), "eventos inalcanzables:\n{}", bad.join("\n"));
}

#[test]
fn scholarship_grant_depends_on_income_and_grades() {
    // Renta baja (familia pobre) y notas suficientes: se concede en algún curso.
    let mut granted = None;
    for i in 0..20 {
        let mut g = new_game(&format!("beca-ok-{i}"));
        g.s.age = 18;
        g.s.edu_level = 2;
        g.s.family_level = 0;
        g.s.job = None;
        g.s.intelligence = 75;
        g.s.money = 50_000;
        g.enroll("computer_science").unwrap();
        g.apply_scholarship().unwrap();
        if g.s.beca.activa {
            granted = Some(g);
            break;
        }
    }
    let g = granted.expect("con renta baja y notas normales la beca se concede en algún momento");
    assert_eq!(g.s.beca.tipo, "grado");
    assert_eq!(g.s.beca.motivo, "concedida");
    assert!(g.s.beca.cuantia > 0, "la cuantía debe ser positiva");
    assert!(g.s.flags.contains("beca_concedida"));
    assert!(g.s.beca.solicitada_curso == Some(g.s.year));
    // El pago entra en las cuentas y no genera deuda de matrícula.
    let before_debt = g.s.student_debt;
    let before_money = g.s.money;
    let mut h = Game::load(&g.save()).unwrap();
    h.s.beca.cuantia = 6000;
    h.tick(&[]).unwrap();
    assert_eq!(h.s.student_debt, before_debt, "con beca la matrícula no suma deuda");
    assert!(h.s.money > before_money - 6000 && h.s.beca.anos >= 1, "debe cobrar la beca");
    assert!(h.s.beca.racha >= 1);

    // Segunda solicitud en el mismo curso: la ventana ya está cerrada.
    let mut again = Game::load(&g.save()).unwrap();
    assert!(again.apply_scholarship().is_err(), "solo se puede pedir una vez por curso");

    // Renta alta: denegada por renta.
    let mut rich = new_game("beca-renta-alta");
    rich.s.age = 18;
    rich.s.edu_level = 2;
    rich.s.family_level = 4;
    rich.s.intelligence = 75;
    rich.enroll("computer_science").unwrap();
    rich.apply_scholarship().unwrap();
    assert!(!rich.s.beca.activa);
    assert_eq!(rich.s.beca.motivo, "renta");
    assert!(rich.s.flags.contains("beca_denegada"));

    // Notas bajas: denegada por nota y a pocas décimas.
    let mut low = new_game("beca-nota-baja");
    low.s.age = 18;
    low.s.edu_level = 2;
    low.s.family_level = 0;
    low.s.nota_media = 57;
    low.s.intelligence = 75;
    low.enroll("computer_science").unwrap();
    low.apply_scholarship().unwrap();
    assert!(!low.s.beca.activa);
    assert_eq!(low.s.beca.motivo, "nota");
    assert!(low.s.beca.por_decimas, "57 se queda a décimas del 60 de grado");
    assert!(low.s.flags.contains("beca_por_decimas"));
}

#[test]
fn scholarship_is_lost_with_bad_grades_and_must_be_repaid() {
    let mut granted = None;
    for i in 0..20 {
        let mut g = new_game(&format!("beca-perdida-{i}"));
        g.s.age = 18;
        g.s.edu_level = 2;
        g.s.family_level = 0;
        g.s.intelligence = 85;
        g.enroll("computer_science").unwrap();
        g.apply_scholarship().unwrap();
        if g.s.beca.activa {
            granted = Some(g);
            break;
        }
    }
    let mut g = granted.expect("debe concederse la beca");
    let cuantia = g.s.beca.cuantia;
    // Curso desastroso: suspende 8 de 10 asignaturas.
    g.s.intelligence = 5;
    g.s.grade = 20;
    g.s.money = 100_000;
    g.tick(&[]).unwrap();
    assert!(!g.s.beca.activa, "con demasiados suspensos se pierde la beca");
    assert_eq!(g.s.beca.motivo, "perdida_notas");
    assert!(g.s.flags.contains("beca_perdida"));
    assert!(g.s.flags.contains("beca_devolucion"));
    let esperado = (cuantia as f64 * 0.5).round() as i64;
    assert_eq!(g.s.beca.devolver, esperado, "debe devolver la mitad del último cobro");
    assert!(g.s.suspensas_curso >= 5, "suspensas: {}", g.s.suspensas_curso);

    // Devolución con dinero en la cuenta.
    let before = g.s.money;
    g.repay_scholarship().unwrap();
    assert_eq!(g.s.beca.devolver, 0);
    assert!(g.s.flags.contains("beca_devuelta"));
    assert_eq!(before - g.s.money, esperado);
    assert!(g.repay_scholarship().is_err(), "ya no queda nada que devolver");
}

#[test]
fn scholarship_is_lost_on_dropout() {
    let mut granted = None;
    for i in 0..20 {
        let mut g = new_game(&format!("beca-abandono-{i}"));
        g.s.age = 18;
        g.s.edu_level = 2;
        g.s.family_level = 1;
        g.enroll("teaching").unwrap();
        g.apply_scholarship().unwrap();
        if g.s.beca.activa {
            granted = Some(g);
            break;
        }
    }
    let mut g = granted.expect("debe concederse la beca");
    g.dropout().unwrap();
    assert!(!g.s.beca.activa);
    assert_eq!(g.s.beca.motivo, "abandono");
    assert!(g.s.beca.devolver > 0);
}

#[test]
fn stage_boundaries() {
    assert_eq!(stage_for(0, false), "baby");
    assert_eq!(stage_for(2, false), "baby");
    assert_eq!(stage_for(3, false), "child");
    assert_eq!(stage_for(6, false), "school");
    assert_eq!(stage_for(12, false), "teen");
    assert_eq!(stage_for(18, false), "youth");
    assert_eq!(stage_for(25, false), "adult");
    assert_eq!(stage_for(64, false), "adult");
    assert_eq!(stage_for(65, false), "retired");
    assert_eq!(stage_for(40, true), "retired");
}
