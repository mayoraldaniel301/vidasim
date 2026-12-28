//! Puente WASM del motor de vidasim. Toda la lógica vive en `game.rs`.
#![recursion_limit = "512"]

pub mod data;
pub mod events;
pub mod game;
pub mod rng;

use events::{parse_events, EventDef};
use game::{Game, NewOpts};
use serde_json::{json, Value};
use std::cell::RefCell;
use wasm_bindgen::prelude::*;

thread_local! {
    static EVENTS: RefCell<Vec<EventDef>> = const { RefCell::new(Vec::new()) };
}

fn with_events<R>(f: impl FnOnce(&[EventDef]) -> R) -> R {
    EVENTS.with(|e| f(&e.borrow()))
}

/// Carga los paquetes de eventos (array de eventos, paquete o {packs:[...]}). Devuelve cuántos hay.
#[wasm_bindgen]
pub fn set_events(json: &str) -> Result<usize, JsValue> {
    let evs = parse_events(json).map_err(|e| JsValue::from_str(&e))?;
    let n = evs.len();
    EVENTS.with(|e| *e.borrow_mut() = evs);
    Ok(n)
}

#[wasm_bindgen]
pub fn event_count() -> usize {
    with_events(|e| e.len())
}

fn ok(extra: Value) -> String {
    let mut obj = json!({ "ok": true });
    if let (Some(o), Some(e)) = (obj.as_object_mut(), extra.as_object()) {
        for (k, v) in e {
            o.insert(k.clone(), v.clone());
        }
    }
    obj.to_string()
}

fn err(msg: impl Into<String>) -> String {
    json!({ "ok": false, "error": msg.into() }).to_string()
}

#[wasm_bindgen]
pub struct Engine {
    game: Game,
}

#[wasm_bindgen]
impl Engine {
    /// Crea una vida nueva. `options_json`: {name?, sex?, country?, family_level?, challenge?, daily?}
    #[wasm_bindgen(constructor)]
    pub fn new(seed: &str, options_json: &str) -> Engine {
        let opts: NewOpts = serde_json::from_str(options_json).unwrap_or_default();
        Engine { game: Game::new(seed, &opts) }
    }

    /// Restaura una partida desde el JSON de `save`.
    pub fn load(save_json: &str) -> Result<Engine, JsValue> {
        Game::load(save_json).map(|game| Engine { game }).map_err(|e| JsValue::from_str(&e))
    }

    pub fn save(&self) -> String {
        self.game.save()
    }

    pub fn view(&self) -> String {
        self.game.view().to_string()
    }

    /// Resumen mínimo para bucles de simulación: mucho más ligero que `view`.
    pub fn status(&self) -> String {
        let s = &self.game.s;
        let pending: Vec<Value> = s
            .pending
            .iter()
            .map(|p| json!({ "event_id": p.event_id, "target_name": p.target_name }))
            .collect();
        let interview = s.interview.as_ref().map(|iv| json!({ "questions": iv.questions }));
        json!({
            "alive": s.alive,
            "age": s.age,
            "can_tick": s.can_play_events(),
            "pending": pending,
            "interview": interview
        })
        .to_string()
    }

    pub fn tick(&mut self) -> String {
        let res = with_events(|evs| self.game.tick(evs));
        match res {
            Ok(()) => ok(json!({})),
            Err(e) => err(e),
        }
    }

    pub fn choose(&mut self, option: usize) -> String {
        let res = with_events(|evs| self.game.choose(option, evs));
        match res {
            Ok(()) => ok(json!({})),
            Err(e) => err(e),
        }
    }

    pub fn activity(&mut self, id: &str) -> String {
        match self.game.activity(id) {
            Ok(()) => ok(json!({})),
            Err(e) => err(e),
        }
    }

    pub fn person_action(&mut self, person_id: u32, action: &str) -> String {
        match self.game.person_action(person_id, action) {
            Ok(()) => ok(json!({})),
            Err(e) => err(e),
        }
    }

    pub fn start_interview(&mut self, career_id: &str) -> String {
        match self.game.start_interview(career_id) {
            Ok(qs) => ok(json!({ "questions": qs })),
            Err(e) => err(e),
        }
    }

    pub fn cancel_interview(&mut self) -> String {
        self.game.cancel_interview();
        ok(json!({}))
    }

    /// `answers`: índices separados por comas, p. ej. "2,0,1".
    pub fn answer_interview(&mut self, answers: &str) -> String {
        let parsed: Result<Vec<u8>, _> = answers.split(',').filter(|s| !s.trim().is_empty()).map(|s| s.trim().parse::<u8>()).collect();
        let Ok(ans) = parsed else {
            return err("Respuestas inválidas");
        };
        match self.game.answer_interview(&ans) {
            Ok(hired) => ok(json!({ "hired": hired })),
            Err(e) => err(e),
        }
    }

    pub fn enroll(&mut self, program_id: &str) -> String {
        match self.game.enroll(program_id) {
            Ok(()) => ok(json!({})),
            Err(e) => err(e),
        }
    }

    pub fn dropout(&mut self) -> String {
        match self.game.dropout() {
            Ok(()) => ok(json!({})),
            Err(e) => err(e),
        }
    }

    /// Solicita la beca MEC en la ventana de este curso.
    pub fn apply_scholarship(&mut self) -> String {
        match self.game.apply_scholarship() {
            Ok(()) => ok(json!({})),
            Err(e) => err(e),
        }
    }

    /// Reclama una denegación de este curso.
    pub fn appeal_scholarship(&mut self) -> String {
        match self.game.appeal_scholarship() {
            Ok(()) => ok(json!({})),
            Err(e) => err(e),
        }
    }

    /// Devuelve de una vez lo que quede pendiente de una beca perdida.
    pub fn repay_scholarship(&mut self) -> String {
        match self.game.repay_scholarship() {
            Ok(()) => ok(json!({})),
            Err(e) => err(e),
        }
    }

    pub fn buy(&mut self, what: &str) -> String {
        match self.game.buy(what) {
            Ok(()) => ok(json!({})),
            Err(e) => err(e),
        }
    }

    pub fn invest(&mut self, kind: &str, pct: i32) -> String {
        match self.game.invest(kind, pct) {
            Ok(()) => ok(json!({})),
            Err(e) => err(e),
        }
    }

    pub fn loan(&mut self, amount: i64) -> String {
        match self.game.loan(amount) {
            Ok(()) => ok(json!({})),
            Err(e) => err(e),
        }
    }

    pub fn repay(&mut self, amount: i64) -> String {
        match self.game.repay(amount) {
            Ok(()) => ok(json!({})),
            Err(e) => err(e),
        }
    }

    /// Continúa la vida con un hijo. Devuelve un motor nuevo.
    pub fn legacy(&mut self, child_id: u32) -> Result<Engine, JsValue> {
        self.game.legacy(child_id).map(|game| Engine { game }).map_err(|e| JsValue::from_str(&e))
    }
}
