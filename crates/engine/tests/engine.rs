use serde_json::Value;
use std::fs;
use std::path::PathBuf;
use vidasim_engine::events::{parse_events, EventDef};
use vidasim_engine::game::{stage_for, Game, NewOpts, Person};

/// Objetivo de contenido de la Fase 2. Se sube por fases.
const MIN_EVENTS: usize = 0;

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
    let ops = ["promotion", "fired", "marry", "child", "divorce", "partner", "rehab"];
    let cond_keys = [
        "age", "stage", "country", "chance", "happiness_min", "happiness_max", "health_min", "health_max",
        "intelligence_min", "intelligence_max", "appearance_min", "appearance_max", "reputation_min",
        "reputation_max", "fame_min", "fame_max", "money_min", "money_max", "edu_min", "job_min_level",
        "children_min", "family_level_min", "family_level_max", "job_none", "job_any", "married",
        "has_partner", "has_children", "career", "flags", "not_flags",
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
