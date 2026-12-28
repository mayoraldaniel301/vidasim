//! Carga y selección de eventos. Los textos viven en `content/events/*.json`.

use crate::rng::Rng;
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashSet};

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct L10n {
    #[serde(default)]
    pub es: String,
    #[serde(default)]
    pub en: String,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct ChainDef {
    pub id: String,
    #[serde(default = "one")]
    pub chance: f64,
}

fn one() -> f64 {
    1.0
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct Fx {
    #[serde(default)]
    pub happiness: i32,
    #[serde(default)]
    pub health: i32,
    #[serde(default)]
    pub intelligence: i32,
    #[serde(default)]
    pub appearance: i32,
    #[serde(default)]
    pub reputation: i32,
    #[serde(default)]
    pub fame: i32,
    #[serde(default)]
    pub money: i64,
    #[serde(default)]
    pub rel_all: i32,
    #[serde(default)]
    pub rel_kind: BTreeMap<String, i32>,
    #[serde(default)]
    pub flags: Vec<String>,
    #[serde(default)]
    pub unflags: Vec<String>,
    #[serde(default)]
    pub ops: Vec<String>,
    #[serde(default)]
    pub death_risk: f64,
    #[serde(default)]
    pub jail_years: u8,
    #[serde(default)]
    pub addiction: i32,
    #[serde(default)]
    pub chain: Vec<ChainDef>,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct Cond {
    pub age: Option<[u8; 2]>,
    pub stage: Option<Vec<String>>,
    pub country: Option<Vec<String>>,
    pub chance: Option<f64>,
    pub happiness_min: Option<i32>,
    pub happiness_max: Option<i32>,
    pub health_min: Option<i32>,
    pub health_max: Option<i32>,
    pub intelligence_min: Option<i32>,
    pub intelligence_max: Option<i32>,
    pub appearance_min: Option<i32>,
    pub appearance_max: Option<i32>,
    pub reputation_min: Option<i32>,
    pub reputation_max: Option<i32>,
    pub fame_min: Option<i32>,
    pub fame_max: Option<i32>,
    pub money_min: Option<i64>,
    pub money_max: Option<i64>,
    pub edu_min: Option<u8>,
    pub job_min_level: Option<u8>,
    pub children_min: Option<usize>,
    pub family_level_min: Option<i32>,
    pub family_level_max: Option<i32>,
    pub job_none: Option<bool>,
    pub job_any: Option<bool>,
    pub married: Option<bool>,
    pub has_partner: Option<bool>,
    pub has_children: Option<bool>,
    pub career: Option<Vec<String>>,
    pub flags: Option<Vec<String>>,
    pub not_flags: Option<Vec<String>>,
    /// Beca MEC: estado, tipo, motivo de la última solicitud y racha de cursos.
    pub beca_activa: Option<bool>,
    pub beca_tipo: Option<Vec<String>>,
    pub beca_motivo: Option<Vec<String>>,
    pub beca_racha_min: Option<u8>,
    pub beca_anios_min: Option<u8>,
    pub beca_devolver_min: Option<i64>,
    /// Expediente académico (nota media 0-100) y si está matriculado.
    pub nota_min: Option<i32>,
    pub nota_max: Option<i32>,
    pub enrolled: Option<bool>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct OptionDef {
    pub label: L10n,
    #[serde(default)]
    pub fx: Fx,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct EventDef {
    pub id: String,
    #[serde(default)]
    pub stage: Vec<String>,
    #[serde(default)]
    pub tags: Vec<String>,
    #[serde(default = "common")]
    pub rarity: String,
    #[serde(default)]
    pub once: bool,
    pub cooldown: Option<u16>,
    pub weight: Option<i64>,
    pub target: Option<String>,
    pub cond: Option<Cond>,
    pub title: L10n,
    pub text: L10n,
    pub options: Vec<OptionDef>,
}

fn common() -> String {
    "common".to_string()
}

impl EventDef {
    pub fn rarity_weight(&self) -> f64 {
        let r = match self.rarity.as_str() {
            "epic" => 5.0,
            "rare" => 24.0,
            _ => 100.0,
        };
        r * (self.weight.unwrap_or(100).max(1) as f64) / 100.0
    }
}

/// Estado de memoria de eventos dentro de una vida.
#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct EventMemory {
    /// id -> última edad en la que ocurrió
    pub last_seen: BTreeMap<String, u8>,
    pub times_seen: BTreeMap<String, u16>,
}

impl EventMemory {
    pub fn is_available(&self, ev: &EventDef, age: u8) -> bool {
        let last = self.last_seen.get(&ev.id).copied();
        match last {
            None => true,
            Some(last_age) => {
                if ev.once {
                    false
                } else {
                    let cd = ev.cooldown.unwrap_or(6).max(1);
                    (age.saturating_sub(last_age) as u16) >= cd
                }
            }
        }
    }

    pub fn remember(&mut self, id: &str, age: u8) {
        self.last_seen.insert(id.to_string(), age);
        *self.times_seen.entry(id.to_string()).or_insert(0) += 1;
    }
}

/// Carga una lista de eventos desde JSON. Acepta un array de eventos o un paquete {events:[...]}.
pub fn parse_events(json: &str) -> Result<Vec<EventDef>, String> {
    let value: serde_json::Value = serde_json::from_str(json).map_err(|e| format!("JSON inválido: {e}"))?;
    let arr = if let Some(a) = value.as_array() {
        a.clone()
    } else if let Some(a) = value.get("events").and_then(|e| e.as_array()) {
        a.clone()
    } else if let Some(a) = value.get("packs").and_then(|p| p.as_array()) {
        // [{"pack": "...", "events":[...]}]
        let mut out = Vec::new();
        for p in a {
            if let Some(evs) = p.get("events").and_then(|e| e.as_array()) {
                out.extend(evs.iter().cloned());
            }
        }
        out
    } else {
        return Err("El JSON debe ser un array de eventos, un paquete o {packs:[...]}".into());
    };
    let mut events: Vec<EventDef> = Vec::with_capacity(arr.len());
    let mut seen: HashSet<String> = HashSet::new();
    for v in arr {
        let ev: EventDef = serde_json::from_value(v).map_err(|e| format!("Evento inválido: {e}"))?;
        if ev.id.is_empty() || ev.options.len() < 2 || ev.options.len() > 4 {
            return Err(format!("Evento inválido: {}", ev.id));
        }
        if !seen.insert(ev.id.clone()) {
            return Err(format!("Id de evento duplicado: {}", ev.id));
        }
        events.push(ev);
    }
    Ok(events)
}

/// Elige un evento por peso entre los candidatos.
pub fn weighted_pick<'a>(candidates: &[&'a EventDef], rng: &mut Rng) -> Option<&'a EventDef> {
    let total: f64 = candidates.iter().map(|e| e.rarity_weight()).sum();
    if total <= 0.0 || candidates.is_empty() {
        return None;
    }
    let mut roll = rng.f64() * total;
    for c in candidates {
        roll -= c.rarity_weight();
        if roll <= 0.0 {
            return Some(c);
        }
    }
    candidates.last().copied()
}
