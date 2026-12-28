//! Estado de una vida y todas sus reglas. Sin dependencias de navegador:
//! se puede probar en nativo con `cargo test`.

use crate::data::*;
use crate::events::*;
use crate::rng::Rng;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::collections::{BTreeMap, BTreeSet, HashSet};

pub const STATE_VERSION: u32 = 1;

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct JobState {
    pub career: String,
    pub level: u8,
    pub years: u16,
    pub performance: i32,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct EnrollState {
    pub program: String,
    pub years_left: u8,
}

/// Beca MEC (cifras estimadas del juego: fija por tipo de estudios + parte
/// variable según renta y expediente).
#[derive(Serialize, Deserialize, Clone, Debug, Default)]
#[serde(default)]
pub struct BecaState {
    pub activa: bool,
    /// bachillerato | fp | grado | master | doctorado | ""
    pub tipo: String,
    /// Cobro anual en moneda local.
    pub cuantia: i64,
    /// Año en que se concedió (el curso de la concesión).
    pub concedida_curso: i32,
    /// Año de la última solicitud (ventana anual, una por curso).
    pub solicitada_curso: Option<i32>,
    /// Año de la última reclamación o recurso.
    pub reclamada_curso: Option<i32>,
    /// concedida | renta | nota | papeleo | perdida_notas | abandono | fin_etapa | ""
    pub motivo: String,
    /// Cursos disfrutados en total.
    pub anos: u8,
    /// Cursos seguidos cobrados (racha de renovación).
    pub racha: u8,
    pub ultima_concesion: Option<i32>,
    pub ultimo_anio_pagado: Option<i32>,
    /// Cantidad pendiente de devolver.
    pub devolver: i64,
    /// La denegación por nota se quedó a pocas décimas.
    pub por_decimas: bool,
    /// Tipo pedido en la solicitud de este curso (para reclamar).
    pub tipo_solicitado: String,
}

/// Tabla de cuantías de la beca: (tipo, fija, variable máxima) en puntos.
/// Son cifras estimadas del juego, no cantidades oficiales.
pub const BECA_TIPOS: [(&str, i64, i64); 5] = [
    ("bachillerato", 120, 90),
    ("fp", 300, 240),
    ("grado", 420, 360),
    ("master", 360, 300),
    ("doctorado", 320, 240),
];

pub fn beca_tabla(tipo: &str) -> Option<(i64, i64)> {
    BECA_TIPOS.iter().find(|(t, _, _)| *t == tipo).map(|(_, f, v)| (*f, *v))
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Person {
    pub id: u32,
    pub name: String,
    /// parent | sibling | friend | partner | spouse | child
    pub kind: String,
    /// mother | father | brother | sister | (vacío)
    pub role: String,
    pub age: i32,
    pub relation: i32,
    pub traits: Vec<String>,
    pub alive: bool,
    pub action_year: Option<i32>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct PendingEvent {
    pub uid: u32,
    pub event_id: String,
    pub target_id: Option<u32>,
    pub target_name: Option<String>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct DiaryEntry {
    pub uid: u32,
    pub age: u8,
    pub year: i32,
    /// birth | event | death | milestone
    pub kind: String,
    pub event_id: Option<String>,
    pub choice: Option<usize>,
    /// clave de mensaje del motor (los textos viven en la interfaz)
    pub msg: Option<String>,
    pub params: BTreeMap<String, String>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct DeathInfo {
    pub cause: String,
    pub age: u8,
    pub year: i32,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct InterviewState {
    pub career: String,
    pub questions: Vec<u8>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Summary {
    pub age: u8,
    pub year: i32,
    pub cause: String,
    pub net_worth: i64,
    pub score: i64,
    pub generation: u32,
    pub children: usize,
    pub married: bool,
    pub career: Option<String>,
    pub career_level: u8,
    pub edu_level: u8,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct GameState {
    pub version: u32,
    pub seed: String,
    pub rng: Rng,
    pub year: i32,
    pub age: u8,
    pub alive: bool,
    pub name: String,
    pub surname: String,
    pub sex: String,
    pub country: String,
    pub family_level: i32,
    pub generation: u32,
    pub challenge: Option<String>,
    pub daily: Option<String>,
    pub happiness: i32,
    pub health: i32,
    pub intelligence: i32,
    pub appearance: i32,
    pub reputation: i32,
    pub fame: i32,
    pub money: i64,
    pub addiction: i32,
    pub jail_years: u8,
    pub retired: bool,
    pub pension: i64,
    pub job: Option<JobState>,
    pub years_worked: u16,
    pub edu_level: u8,
    pub enroll: Option<EnrollState>,
    pub grade: i32,
    pub student_debt: i64,
    pub scholarship: bool,
    #[serde(default)]
    pub beca: BecaState,
    /// Expediente académico: nota media acumulada (0-100; 74 = 7,4).
    #[serde(default)]
    pub nota_media: i32,
    #[serde(default)]
    pub cursos_cursados: u8,
    #[serde(default)]
    pub aprobadas_curso: u8,
    #[serde(default)]
    pub suspensas_curso: u8,
    #[serde(default)]
    pub creditos_aprobados: u16,
    #[serde(default)]
    pub creditos_suspensos: u16,
    pub house: u8,
    pub car: u8,
    pub stocks: i64,
    pub crypto: i64,
    pub business: i64,
    pub debt: i64,
    pub cycle: f64,
    pub actions_left: u8,
    pub people: Vec<Person>,
    pub next_person_id: u32,
    pub next_uid: u32,
    pub flags: BTreeSet<String>,
    pub memory: EventMemory,
    pub pending: Vec<PendingEvent>,
    pub diary: Vec<DiaryEntry>,
    pub death: Option<DeathInfo>,
    pub year_risk: f64,
    pub low_perf_years: u8,
    pub last_apply_year: Option<i32>,
    pub interview: Option<InterviewState>,
    pub summary: Option<Summary>,
}

impl GameState {
    /// Se puede avanzar de año cuando no hay decisiones ni entrevistas pendientes.
    pub fn can_play_events(&self) -> bool {
        self.alive && self.pending.is_empty() && self.interview.is_none()
    }
}

#[derive(Deserialize, Clone, Debug, Default)]
pub struct NewOpts {
    pub name: Option<String>,
    pub sex: Option<String>,
    pub country: Option<String>,
    pub family_level: Option<i32>,
    pub challenge: Option<String>,
    pub daily: Option<String>,
}

const START_YEAR: i32 = 2026;
const HOUSE_PRICES: [i64; 4] = [6000, 12000, 20000, 40000]; // en puntos
const CAR_PRICES: [i64; 3] = [1200, 2800, 7000];
const BUSINESS_SMALL: i64 = 3000;
const BUSINESS_LARGE: i64 = 12000;
/// Tope de deuda en puntos (se multiplica por 10 y por el coste del país).
/// La deuda crece con intereses hasta este tope, pero no puede pasarlo.
pub const DEBT_CAP_POINTS: i64 = 4000;
/// A partir de esta fracción del tope salta el aviso previo.
pub const DEBT_WARN_FRACTION: f64 = 0.6;
const INHERITANCE: [i64; 5] = [30, 250, 900, 3500, 11000];
const FAMILY_WEIGHTS: [i32; 5] = [22, 27, 28, 16, 7];

pub fn stage_for(age: u8, retired: bool) -> &'static str {
    if retired {
        "retired"
    } else {
        match age {
            0..=2 => "baby",
            3..=5 => "child",
            6..=11 => "school",
            12..=17 => "teen",
            18..=24 => "youth",
            25..=64 => "adult",
            _ => "retired",
        }
    }
}

pub fn person_hazard(age: i32) -> f64 {
    if age < 45 {
        0.0008
    } else if age < 60 {
        0.006 + (age - 45) as f64 * 0.0009
    } else if age < 75 {
        0.020 + (age - 60) as f64 * 0.0032
    } else if age < 90 {
        0.068 + (age - 75) as f64 * 0.0085
    } else {
        0.20 + (age - 90) as f64 * 0.03
    }
}

pub struct Game {
    pub s: GameState,
}

impl Game {
    // ------------------------------------------------------------------ creación

    pub fn new(seed_label: &str, opts: &NewOpts) -> Game {
        let mut rng = Rng::from_label(seed_label);
        let country_code = match &opts.country {
            Some(c) if COUNTRIES.iter().any(|x| x.code == c.as_str()) => c.clone(),
            _ => rng.pick(COUNTRIES).code.to_string(),
        };
        let c = country(country_code.as_str());
        let group = c.names;
        let (male, female, surnames) = name_pool(group);
        let sex = match opts.sex.as_deref() {
            Some("m") => "m".to_string(),
            Some("f") => "f".to_string(),
            _ => {
                if rng.chance(0.5) {
                    "m".to_string()
                } else {
                    "f".to_string()
                }
            }
        };
        let name = match &opts.name {
            Some(n) if !n.trim().is_empty() => n.trim().chars().take(18).collect::<String>(),
            _ => {
                if sex == "m" {
                    rng.pick(male).to_string()
                } else {
                    rng.pick(female).to_string()
                }
            }
        };
        let surname = rng.pick(surnames).to_string();
        let family_level = match opts.family_level {
            Some(f) => f.clamp(0, 4),
            None => weighted_family(&mut rng),
        };

        let mut s = GameState {
            version: STATE_VERSION,
            seed: seed_label.to_string(),
            rng,
            year: START_YEAR,
            age: 0,
            alive: true,
            name,
            surname,
            sex,
            country: country_code,
            family_level,
            generation: 1,
            challenge: opts.challenge.clone().filter(|c| !c.is_empty()),
            daily: opts.daily.clone().filter(|d| !d.is_empty()),
            happiness: 72,
            health: 88,
            intelligence: 45,
            appearance: 50,
            reputation: 50,
            fame: 0,
            money: 0,
            addiction: 0,
            jail_years: 0,
            retired: false,
            pension: 0,
            job: None,
            years_worked: 0,
            edu_level: 0,
            enroll: None,
            grade: 60,
            student_debt: 0,
            scholarship: false,
            beca: BecaState::default(),
            nota_media: 0,
            cursos_cursados: 0,
            aprobadas_curso: 0,
            suspensas_curso: 0,
            creditos_aprobados: 0,
            creditos_suspensos: 0,
            house: 0,
            car: 0,
            stocks: 0,
            crypto: 0,
            business: 0,
            debt: 0,
            cycle: 1.0,
            actions_left: 2,
            people: Vec::new(),
            next_person_id: 1,
            next_uid: 1,
            flags: BTreeSet::new(),
            memory: EventMemory::default(),
            pending: Vec::new(),
            diary: Vec::new(),
            death: None,
            year_risk: 0.0,
            low_perf_years: 0,
            last_apply_year: None,
            interview: None,
            summary: None,
        };

        // rasgos de nacimiento
        s.intelligence = s.rng.range(35, 62) as i32;
        s.appearance = s.rng.range(38, 64) as i32;
        s.happiness = s.rng.range(66, 80) as i32;
        s.health = s.rng.range(82, 95) as i32;

        match s.challenge.as_deref() {
            Some("poor_to_president") | Some("selfmade") => s.family_level = 0,
            Some("survivor") => s.health = 25,
            Some("famous_25") => {
                s.fame = 30;
                s.appearance = 78;
            }
            _ => {}
        }

        let mut game = Game { s };
        game.add_initial_family();
        let cc = game.s.country.clone();
        game.diary_msg("birth", &[("country", cc)]);
        game
    }

    pub fn from_state(s: GameState) -> Game {
        Game { s }
    }

    fn add_initial_family(&mut self) {
        let group = country(&self.s.country).names;
        let (male, female, _) = name_pool(group);
        let mother_age = self.s.rng.range(22, 42) as i32;
        let father_age = self.s.rng.range(23, 48) as i32;
        let mother = self.s.rng.pick(female).to_string();
        let father = self.s.rng.pick(male).to_string();
        let m_rel = self.s.rng.range(76, 96) as i32;
        let f_rel = self.s.rng.range(72, 94) as i32;
        self.push_person("parent", "mother", mother, mother_age, m_rel);
        self.push_person("parent", "father", father, father_age, f_rel);
        let siblings = if self.s.rng.chance(0.34) {
            1
        } else if self.s.rng.chance(0.26) {
            2
        } else {
            0
        };
        for _ in 0..siblings {
            let is_brother = self.s.rng.chance(0.5);
            let name = if is_brother {
                self.s.rng.pick(male).to_string()
            } else {
                self.s.rng.pick(female).to_string()
            };
            let age = self.s.rng.range(1, 9) as i32;
            let rel = self.s.rng.range(60, 92) as i32;
            let role = if is_brother { "brother" } else { "sister" };
            self.push_person("sibling", role, name, age, rel);
        }
    }

    fn new_person(&mut self, kind: &str, role: &str, name: String, age: i32, relation: i32) -> u32 {
        let id = self.s.next_person_id;
        self.s.next_person_id += 1;
        let mut traits = Vec::new();
        let pool: Vec<&str> = TRAITS.to_vec();
        while traits.len() < 2 {
            let t = self.s.rng.pick(&pool).to_string();
            if !traits.contains(&t) {
                traits.push(t);
            }
        }
        self.s.people.push(Person {
            id,
            name,
            kind: kind.to_string(),
            role: role.to_string(),
            age,
            relation: relation.clamp(0, 100),
            traits,
            alive: true,
            action_year: None,
        });
        id
    }

    fn push_person(&mut self, kind: &str, role: &str, name: String, age: i32, relation: i32) -> u32 {
        self.new_person(kind, role, name, age, relation)
    }

    fn random_name_for(&mut self, want_sex: &str) -> String {
        let group = country(&self.s.country).names;
        let (male, female, _) = name_pool(group);
        if want_sex == "m" {
            self.s.rng.pick(male).to_string()
        } else {
            self.s.rng.pick(female).to_string()
        }
    }

    // ------------------------------------------------------------------ utilidades

    fn cdef(&self) -> &'static CountryDef {
        country(&self.s.country)
    }

    /// Convierte "puntos" de evento a moneda local (1 punto = 10 unidades × coste del país).
    fn pts(&self, points: i64) -> i64 {
        (points as f64 * self.cdef().cost * 10.0).round() as i64
    }

    pub fn stage(&self) -> &'static str {
        stage_for(self.s.age, self.s.retired)
    }

    fn clamp_stats(&mut self) {
        self.s.happiness = self.s.happiness.clamp(0, 100);
        self.s.health = self.s.health.clamp(0, 100);
        self.s.intelligence = self.s.intelligence.clamp(0, 100);
        self.s.appearance = self.s.appearance.clamp(0, 100);
        self.s.reputation = self.s.reputation.clamp(0, 100);
        self.s.fame = self.s.fame.clamp(0, 100);
        self.s.addiction = self.s.addiction.clamp(0, 100);
    }

    fn add_money(&mut self, delta: i64) {
        self.s.money += delta;
        if self.s.money < 0 {
            self.s.debt += -self.s.money;
            self.s.money = 0;
        }
    }

    fn diary_msg(&mut self, msg: &str, params: &[(&str, String)]) {
        let uid = self.s.next_uid;
        self.s.next_uid += 1;
        let mut map = BTreeMap::new();
        for (k, v) in params {
            map.insert(k.to_string(), v.clone());
        }
        self.s.diary.push(DiaryEntry {
            uid,
            age: self.s.age,
            year: self.s.year,
            kind: "milestone".to_string(),
            event_id: None,
            choice: None,
            msg: Some(msg.to_string()),
            params: map,
        });
    }

    fn diary_event(&mut self, event_id: &str, choice: usize, target: Option<&str>) {
        let uid = self.s.next_uid;
        self.s.next_uid += 1;
        let mut params = BTreeMap::new();
        if let Some(t) = target {
            params.insert("target".to_string(), t.to_string());
        }
        self.s.diary.push(DiaryEntry {
            uid,
            age: self.s.age,
            year: self.s.year,
            kind: "event".to_string(),
            event_id: Some(event_id.to_string()),
            choice: Some(choice),
            msg: None,
            params,
        });
    }

    fn stat(&self, name: &str) -> i32 {
        match name {
            "health" => self.s.health,
            "appearance" => self.s.appearance,
            "reputation" => self.s.reputation,
            "fame" => self.s.fame,
            "happiness" => self.s.happiness,
            _ => self.s.intelligence,
        }
    }

    fn alive_people(&self) -> impl Iterator<Item = &Person> {
        self.s.people.iter().filter(|p| p.alive)
    }

    pub fn has_kind(&self, kind: &str) -> bool {
        self.alive_people().any(|p| p.kind == kind)
    }

    pub fn net_worth(&self) -> i64 {
        let house_val = if self.s.house > 0 { self.pts(HOUSE_PRICES[(self.s.house - 1) as usize]) * 9 / 10 } else { 0 };
        let car_val = if self.s.car > 0 { self.pts(CAR_PRICES[(self.s.car - 1) as usize]) / 2 } else { 0 };
        self.s.money + house_val + car_val + self.s.stocks + self.s.crypto + self.s.business - self.s.debt - self.s.student_debt
    }

    pub fn salary_for(&self, career_id: &str, level: u8) -> i64 {
        match career(career_id) {
            Some(def) => (def.base as f64 * def.growth.powi(level as i32) * self.cdef().cost * self.s.cycle).round() as i64,
            None => 0,
        }
    }

    fn loan_limit(&self) -> i64 {
        match &self.s.job {
            Some(job) if !self.s.retired => (self.salary_for(&job.career, job.level) as f64 * 0.7) as i64,
            _ => 0,
        }
    }

    // ------------------------------------------------------------------ año

    pub fn tick(&mut self, events: &[EventDef]) -> Result<(), String> {
        if !self.s.alive {
            return Err("Esta vida ya terminó".into());
        }
        if !self.s.pending.is_empty() {
            return Err("Primero resuelve la decisión pendiente".into());
        }
        if self.s.interview.is_some() {
            return Err("Termina la entrevista en curso".into());
        }

        self.s.age = self.s.age.saturating_add(1);
        self.s.year += 1;
        self.s.actions_left = 2;
        self.s.year_risk = 0.0;
        self.s.interview = None;
        for p in self.s.people.iter_mut() {
            if p.alive {
                p.age += 1;
                p.action_year = None;
            }
        }

        let jailed = self.s.jail_years > 0;

        // etapa escolar automática
        if self.s.age == 6 && self.s.edu_level < 1 {
            self.s.edu_level = 1;
            self.s.flags.insert("started_school".into());
            self.diary_msg("started_school", &[]);
        }
        if self.s.age == 12 && self.s.edu_level < 2 {
            self.s.flags.insert("started_high_school".into());
            self.diary_msg("started_high_school", &[]);
        }
        if self.s.age == 18 && self.s.edu_level < 2 {
            // Quien no haya repetido ni dejado los estudios termina la secundaria.
            self.s.edu_level = 2;
            self.s.flags.insert("finished_high_school".into());
            self.diary_msg("finished_high_school", &[]);
        }
        if self.s.age == 6 {
            let n = self.s.rng.range(1, 2);
            for _ in 0..n {
                let sex = if self.s.rng.chance(0.5) { "m" } else { "f" };
                let name = self.random_name_for(sex);
                let rel = self.s.rng.range(62, 88) as i32;
                let friend_age = self.s.age as i32 + self.s.rng.range(-1, 1) as i32;
                self.new_person("friend", "", name, friend_age, rel);
            }
            self.diary_msg("first_friends", &[]);
        }

        if jailed {
            self.s.jail_years -= 1;
            self.diary_msg("jail_year", &[("left", self.s.jail_years.to_string())]);
            if self.s.jail_years == 0 {
                self.diary_msg("released", &[]);
            }
        } else {
            self.progress_education();
            self.progress_work();
        }

        self.finance(jailed);
        if !jailed {
            self.progress_people();
        }
        self.drift_stats();
        self.clamp_stats();

        // muerte natural
        let h = self.hazard();
        if self.s.rng.chance(h) {
            let cause = self.pick_cause();
            self.finalize_death(&cause);
            return Ok(());
        }

        if !jailed {
            self.queue_events(events);
        }
        Ok(())
    }

    fn progress_education(&mut self) {
        let Some(en) = self.s.enroll.clone() else { return };
        let Some(prog) = program(&en.program) else {
            self.s.enroll = None;
            return;
        };
        let quality = 0.42 + 0.36 * (self.s.intelligence as f64 / 100.0) + 0.2 * (self.s.grade as f64 / 100.0) + self.s.rng.f64() * 0.12;
        self.s.grade = ((self.s.grade as f64 * 0.45) + (100.0 * quality) * 0.55).round().clamp(0.0, 100.0) as i32;
        // Expediente del curso: 10 asignaturas de 6 créditos.
        let jitter = self.s.rng.range(-4, 4) as f64;
        let base = (0.6 * self.s.grade as f64 + 0.4 * self.s.intelligence as f64 + jitter) / 10.0;
        let aprobadas = ((base + 1.0).round() as i32).clamp(0, 10) as u8;
        let suspensas = 10u8 - aprobadas;
        self.s.aprobadas_curso = aprobadas;
        self.s.suspensas_curso = suspensas;
        self.s.cursos_cursados = self.s.cursos_cursados.saturating_add(1);
        self.s.creditos_aprobados = self.s.creditos_aprobados.saturating_add(aprobadas as u16 * 6);
        self.s.creditos_suspensos = self.s.creditos_suspensos.saturating_add(suspensas as u16 * 6);
        let n = self.s.cursos_cursados as f64;
        self.s.nota_media = if n <= 1.0 || self.s.nota_media == 0 {
            self.s.grade
        } else {
            ((self.s.nota_media as f64 * (n - 1.0) + self.s.grade as f64) / n).round() as i32
        };
        // La beca exige aprobar al menos 8 de las 10 asignaturas (6 créditos cada una).
        if self.s.beca.activa && self.s.beca.tipo != "bachillerato" && aprobadas < 8 {
            self.lose_beca("perdida_notas");
        }
        let years_left = en.years_left.saturating_sub(1);
        if years_left == 0 && suspensas >= 5 {
            // Repite curso: se queda un año más en el mismo programa.
            self.s.enroll = Some(EnrollState { program: en.program, years_left: 1 });
            self.s.happiness -= 3;
            self.diary_msg("course_repeated", &[("program", prog.id.to_string())]);
        } else if years_left == 0 {
            self.s.enroll = None;
            if prog.level > self.s.edu_level {
                self.s.edu_level = prog.level;
            }
            self.s.flags.insert(format!("grad_{}", prog.id));
            self.s.happiness += 8;
            self.s.reputation += 3;
            self.s.intelligence += 2;
            self.diary_msg("graduated", &[("program", prog.id.to_string()), ("grade", self.s.grade.to_string())]);
        } else {
            self.s.enroll = Some(EnrollState { program: en.program, years_left });
        }
    }

    fn progress_work(&mut self) {
        if self.s.enroll.is_some() {
            return;
        }
        let retire_age = self.cdef().retire_age;
        if self.s.age >= retire_age && !self.s.retired {
            let pension = match &self.s.job {
                Some(job) => (self.salary_for(&job.career, job.level) as f64 * 0.55) as i64,
                None => self.pts(300),
            };
            self.s.pension = pension;
            let had_job = self.s.job.is_some();
            self.s.retired = true;
            self.s.job = None;
            self.s.flags.insert("retired".into());
            if had_job {
                self.diary_msg("retired", &[("pension", pension.to_string())]);
            } else {
                self.diary_msg("retired_poor", &[("pension", pension.to_string())]);
            }
            self.s.happiness += 3;
            return;
        }
        if self.s.retired {
            return;
        }
        let Some(job) = self.s.job.clone() else {
            self.s.low_perf_years = 0;
            return;
        };
        let Some(def) = career(&job.career) else {
            self.s.job = None;
            return;
        };
        let key = self.stat(def.key_stat) as f64;
        let target = 26.0 + key * 0.46 + self.s.rng.range(6, 34) as f64 + self.s.edu_level as f64 * 1.5;
        let perf = ((job.performance as f64) * 0.62 + target * 0.38).clamp(0.0, 100.0);
        let mut new_job = job.clone();
        new_job.performance = perf.round() as i32;
        new_job.years += 1;
        self.s.job = Some(new_job);

        if perf >= 62.0 && job.level < def.max_level {
            let p = (((perf - 55.0) / 100.0) * 0.9).clamp(0.0, 0.72);
            if self.s.rng.chance(p) {
                self.promote();
            }
        } else if perf < 33.0 {
            self.s.low_perf_years += 1;
            if self.s.rng.chance(0.28 + 0.16 * self.s.low_perf_years as f64) {
                let career_id = job.career.clone();
                self.s.job = None;
                self.s.low_perf_years = 0;
                self.s.happiness -= 10;
                self.s.reputation -= 2;
                self.diary_msg("fired", &[("career", career_id)]);
            }
        } else {
            self.s.low_perf_years = 0;
        }
    }

    fn promote(&mut self) {
        let Some(mut job) = self.s.job.clone() else { return };
        let Some(def) = career(&job.career) else { return };
        if job.level >= def.max_level {
            return;
        }
        job.level += 1;
        job.performance = 58;
        let career_id = job.career.clone();
        let level = job.level;
        self.s.job = Some(job);
        self.s.flags.insert(format!("joblevel_{level}"));
        self.s.happiness += 6;
        self.s.reputation += 2;
        self.diary_msg("promoted", &[("career", career_id), ("rank", level.to_string())]);
    }

    fn finance(&mut self, jailed: bool) {
        let cost = self.cdef().cost;
        let tax_rate = self.cdef().tax;
        let age = self.s.age;
        let fam = self.s.family_level;

        // ciclo económico: paseo aleatorio con reversión a la media
        self.s.cycle = (self.s.cycle + 0.05 * (1.0 - self.s.cycle) + 0.045 * self.s.rng.normal()).clamp(0.62, 1.45);
        let cycle = self.s.cycle;

        let mut income: f64 = 0.0;
        let mut taxable: f64 = 0.0;

        if !jailed {
            if let Some(job) = self.s.job.clone() {
                let salary = self.salary_for(&job.career, job.level) as f64;
                income += salary;
                taxable += salary;
                self.s.years_worked += 1;
            }
            if self.s.retired {
                income += self.s.pension as f64;
                taxable += self.s.pension as f64 * 0.6;
            }
        }
        // Asignación infantil y apoyos: en puntos × 10 × coste
        if !jailed && age < 18 {
            income += (6.0 + 4.0 * fam as f64) * 100.0 * cost;
        }
        if !jailed && (18..=24).contains(&age) {
            if self.s.job.is_none() && !self.s.retired {
                if self.s.enroll.is_some() {
                    if fam >= 2 {
                        income += 300.0 * 10.0 * cost;
                    }
                } else {
                    income += 380.0 * 10.0 * cost;
                }
            }
        }
        if !jailed && age >= 25 && self.s.job.is_none() && !self.s.retired {
            income += 360.0 * 10.0 * cost;
        }

        // Beca MEC de bachillerato: dura hasta los 18.
        if self.s.beca.activa && self.s.beca.tipo == "bachillerato" && age >= 18 {
            self.s.beca.activa = false;
            self.s.scholarship = false;
            self.s.beca.racha = 0;
            self.s.beca.motivo = "fin_etapa".into();
            self.diary_msg("beca_fin", &[]);
        }
        // Gasto fijo de vida: se ajusta a lo que de verdad entra. Quien cobra
        // poco o nada gasta el mínimo (300 puntos); quien cobra bien gasta más,
        // con un techo de 800 puntos. Así una vida pasiva no se hunde sin fin.
        let living_base = if income > 0.0 {
            (income / (10.0 * cost) * 0.62).clamp(300.0, 800.0)
        } else {
            300.0
        };
        let mut expenses: f64 = 0.0;
        if age >= 25 {
            expenses += living_base * 10.0 * cost;
            if self.s.house > 0 {
                expenses *= 0.75;
                expenses += 100.0 * 10.0 * self.s.house as f64 * cost;
            }
        } else if age >= 18 {
            if self.s.job.is_some() {
                expenses += 520.0 * 10.0 * cost;
                if self.s.house > 0 {
                    expenses *= 0.75;
                }
                expenses += 100.0 * 10.0 * self.s.house as f64 * cost;
            } else if self.s.enroll.is_none() && fam < 2 {
                expenses += 260.0 * 10.0 * cost;
            }
        }
        if jailed {
            expenses = 350.0 * 10.0 * cost;
        }
        if self.s.car > 0 && !jailed {
            expenses += 50.0 * 10.0 * self.s.car as f64 * cost;
        }
        let minor_children = self.s.people.iter().filter(|p| p.alive && p.kind == "child" && p.age < 18).count();
        if age >= 25 || self.s.job.is_some() {
            expenses += 200.0 * 10.0 * minor_children as f64 * cost;
        } else if age >= 18 {
            expenses += 60.0 * 10.0 * minor_children as f64 * cost;
        }

        // Beca MEC: cobro anual mientras se estudia. No cuenta para el gasto fijo
        // de vida (se calculó antes), así que llega íntegro al bolsillo.
        if !jailed {
            let year = self.s.year;
            let beca_tipo = self.s.beca.tipo.clone();
            let estudia = self.s.enroll.is_some() || (beca_tipo == "bachillerato" && age <= 17);
            if self.s.beca.activa && estudia && self.s.beca.cuantia > 0 {
                income += self.s.beca.cuantia as f64;
                let b = &mut self.s.beca;
                b.anos = b.anos.saturating_add(1);
                b.racha = if b.ultimo_anio_pagado == Some(year - 1) { b.racha.saturating_add(1) } else { 1 };
                b.ultimo_anio_pagado = Some(year);
            }
        }

        // matrícula: deuda o beca
        if !jailed {
            if let Some(en) = self.s.enroll.clone() {
                if let Some(prog) = program(&en.program) {
                    if !self.s.beca.activa {
                        self.s.student_debt += (prog.cost as f64 * 10.0 * cost).round() as i64;
                    }
                }
            }
        }

        // inversiones y negocio
        if !jailed {
            if self.s.stocks > 0 {
                let ret = (cycle - 1.0) * 0.8 + 0.06 + 0.13 * self.s.rng.normal();
                self.s.stocks = ((self.s.stocks as f64) * (1.0 + ret)).max(0.0).round() as i64;
            }
            if self.s.crypto > 0 {
                let ret = (0.05 + 0.62 * self.s.rng.normal()).clamp(-0.75, 1.7);
                self.s.crypto = ((self.s.crypto as f64) * (1.0 + ret)).max(0.0).round() as i64;
            }
            if self.s.business > 0 {
                let profit_rate = 0.11 + 0.3 * (cycle - 1.0) + 0.14 * self.s.rng.normal();
                let profit = (self.s.business as f64) * profit_rate;
                income += profit;
                let value_change = 0.5 * (cycle - 1.0) + 0.06 * self.s.rng.normal();
                self.s.business = ((self.s.business as f64) * (1.0 + value_change)).max(0.0).round() as i64;
                if self.s.business < (100.0 * 10.0 * cost) as i64 {
                    self.s.business = 0;
                    self.s.happiness -= 10;
                    self.diary_msg("business_bankrupt", &[]);
                }
            }
        }

        // intereses y devolución de deudas
        let mut tax = taxable * tax_rate;
        if self.s.debt > 0 {
            self.s.debt = ((self.s.debt as f64) * 1.05).round() as i64;
        }
        if self.s.student_debt > 0 {
            if self.s.enroll.is_some() {
                self.s.student_debt = ((self.s.student_debt as f64) * 1.02).round() as i64;
            } else {
                self.s.student_debt = ((self.s.student_debt as f64) * 1.03).round() as i64;
                let pay = ((income.max(0.0) * 0.06).round() as i64).min(self.s.student_debt);
                self.s.student_debt -= pay;
                if self.s.student_debt < 5 {
                    self.s.student_debt = 0;
                }
            }
        }
        if self.s.beca.devolver > 0 {
            let pay = if jailed { 0 } else { ((income.max(0.0) * 0.08).round() as i64).min(self.s.beca.devolver) };
            self.s.beca.devolver -= pay;
            if self.s.beca.devolver <= 5 {
                self.s.beca.devolver = 0;
                if !self.s.flags.contains("beca_devuelta") {
                    self.s.flags.insert("beca_devuelta".into());
                    self.diary_msg("beca_devuelta", &[]);
                }
            }
        }
        if tax < 0.0 {
            tax = 0.0;
        }
        let net = income - tax - expenses;
        self.s.money += net.round() as i64;
        if self.s.money < 0 {
            self.s.debt += -self.s.money;
            self.s.money = 0;
            self.s.happiness -= 4;
            if !self.s.flags.contains("in_debt") {
                self.s.flags.insert("in_debt".into());
                self.diary_msg("in_debt", &[]);
            }
        } else if self.s.flags.contains("in_debt") {
            self.s.flags.remove("in_debt");
        }
        if self.s.debt > 0 && self.s.money > 0 {
            let pay = (self.s.money / 4).min(self.s.debt);
            self.s.money -= pay;
            self.s.debt -= pay;
        }

        // Aviso previo, tope de deuda y recuperación.
        let cap = self.pts(DEBT_CAP_POINTS);
        let warn = (cap as f64 * DEBT_WARN_FRACTION).round() as i64;
        if self.s.debt >= warn && self.s.debt < cap && !self.s.flags.contains("debt_warned") {
            self.s.flags.insert("debt_warned".into());
            self.s.happiness -= 2;
            self.diary_msg("debt_warning", &[]);
        } else if self.s.debt < warn / 2 && self.s.flags.contains("debt_warned") {
            self.s.flags.remove("debt_warned");
        }
        if self.s.debt >= cap {
            self.s.debt = cap;
            if !self.s.flags.contains("debt_capped") {
                self.s.flags.insert("debt_capped".into());
                self.s.happiness -= 5;
                self.diary_msg("debt_capped", &[]);
            }
        } else if self.s.debt < cap / 2 && self.s.flags.contains("debt_capped") {
            self.s.flags.remove("debt_capped");
        }
    }

    fn progress_people(&mut self) {
        let n = self.s.people.len();
        let mut events: Vec<(usize, String)> = Vec::new();
        for i in 0..n {
            if !self.s.people[i].alive {
                continue;
            }
            let kind = self.s.people[i].kind.clone();
            let age = self.s.people[i].age;
            let action_done = self.s.people[i].action_year == Some(self.s.year);
            let mut h = person_hazard(age);
            if kind == "child" {
                h *= 0.45;
                if age < 18 {
                    h = 0.0006;
                }
            }
            if self.s.rng.chance(h) {
                events.push((i, "died".into()));
                continue;
            }
            // enfriamiento de la relación si no compartes tiempo
            if !action_done && matches!(kind.as_str(), "friend" | "partner" | "spouse") {
                let rel = self.s.people[i].relation;
                if rel > 28 {
                    self.s.people[i].relation = rel - 1;
                }
            }
        }
        for (i, _) in events {
            let person = self.s.people[i].clone();
            self.s.people[i].alive = false;
            self.diary_msg("person_died", &[("name", person.name.clone()), ("kind", person.kind.clone()), ("role", person.role.clone())]);
            let loss = match person.kind.as_str() {
                "parent" => 13,
                "spouse" | "partner" => 22,
                "child" => 28,
                "sibling" => 10,
                "friend" => 7,
                _ => 8,
            };
            self.s.happiness -= loss;
            if person.kind == "parent" {
                let fam = self.s.family_level.clamp(0, 4) as usize;
                let factor = 0.6 + 0.7 * self.s.rng.f64();
                let amount = self.pts(((INHERITANCE[fam] as f64) * factor).round() as i64);
                if amount > 0 {
                    self.s.money += amount;
                    self.diary_msg("inheritance", &[("amount", amount.to_string()), ("name", person.name.clone())]);
                }
            }
        }
    }

    fn drift_stats(&mut self) {
        let age = self.s.age;
        if age >= 40 {
            self.s.health -= self.s.rng.range(0, 2) as i32 + ((age - 40) / 25) as i32;
        }
        if age >= 65 {
            self.s.health -= self.s.rng.range(0, 2) as i32;
        }
        if age >= 80 {
            self.s.health -= 1;
        }
        if self.s.addiction > 0 {
            self.s.health -= (self.s.addiction / 30).max(1);
            self.s.happiness -= self.s.rng.range(0, 2) as i32;
        }
        if age < 18 {
            self.s.health += 1;
        }
        if age >= 30 && self.s.rng.chance(0.5) {
            self.s.appearance -= 1;
        }
        if age >= 70 && self.s.rng.chance(0.5) {
            self.s.intelligence -= 1;
        }
        if self.s.happiness > 54 && self.s.rng.chance(0.45) {
            self.s.happiness -= 1;
        } else if self.s.happiness < 46 && self.s.rng.chance(0.4) {
            self.s.happiness += 1;
        }
        for f in ["cancer", "heart", "dementia"] {
            if self.s.flags.contains(f) {
                self.s.health -= 1;
            }
        }
    }

    fn hazard(&self) -> f64 {
        let age = self.s.age as f64;
        let c = self.cdef();
        let base = if age < 1.0 {
            0.004
        } else if age < 5.0 {
            0.0006
        } else if age < 40.0 {
            0.0007
        } else if age < 65.0 {
            0.0007 + (age - 40.0) * 0.0008
        } else if age < 80.0 {
            0.0207 + (age - 65.0) * 0.0045
        } else if age < 90.0 {
            0.0882 + (age - 80.0) * 0.012
        } else if age < 100.0 {
            0.2082 + (age - 90.0) * 0.024
        } else {
            0.4482 + (age - 100.0) * 0.055
        };
        let mut h = base * (80.0 / c.life_exp).powf(2.0).clamp(0.5, 2.2);
        let health = self.s.health as f64;
        h *= if health < 20.0 {
            3.5
        } else if health < 40.0 {
            2.0
        } else if health < 60.0 {
            1.3
        } else if health >= 85.0 {
            0.75
        } else {
            1.0
        };
        if self.s.addiction > 40 {
            h *= 1.6;
        } else if self.s.addiction > 0 {
            h *= 1.2;
        }
        let chronic = ["cancer", "heart", "dementia"].iter().filter(|f| self.s.flags.contains(**f)).count();
        h *= 1.0 + 0.55 * chronic as f64;
        h.clamp(0.0, 0.97)
    }

    fn pick_cause(&mut self) -> String {
        let age = self.s.age;
        if age < 1 {
            return "infant_illness".into();
        }
        let mut table: Vec<(&str, f64)> = Vec::new();
        table.push(("old_age", if age >= 80 { ((age - 78) as f64).powi(2) * 1.4 } else { 0.0 }));
        table.push(("heart", 10.0 + if self.s.flags.contains("heart") { 45.0 } else { 0.0 } + if age >= 65 { 10.0 } else { 0.0 }));
        table.push(("cancer", 9.0 + if self.s.flags.contains("cancer") { 45.0 } else { 0.0 }));
        table.push(("stroke", 6.0 + if age >= 70 { 9.0 } else { 0.0 }));
        table.push(("respiratory", 3.0 + (100 - self.s.health) as f64 * 0.25 + if age >= 75 { 6.0 } else { 0.0 }));
        table.push(("accident", if age < 55 { 10.0 } else { 4.0 }));
        table.push(("addiction", (self.s.addiction as f64) * 0.55));
        table.push(("dementia", if self.s.flags.contains("dementia") { 30.0 } else { if age >= 85 { 6.0 } else { 0.0 } }));
        table.push(("unknown", 3.0));
        let total: f64 = table.iter().map(|(_, w)| w).sum();
        let mut roll = self.s.rng.f64() * total;
        for (name, w) in table {
            roll -= w;
            if roll <= 0.0 {
                return name.to_string();
            }
        }
        "unknown".into()
    }

    fn finalize_death(&mut self, cause: &str) {
        if !self.s.alive {
            return;
        }
        let last_job = self.s.job.clone();
        self.s.alive = false;
        self.s.pending.clear();
        self.s.interview = None;
        self.s.job = None;
        self.s.enroll = None;
        self.s.death = Some(DeathInfo { cause: cause.to_string(), age: self.s.age, year: self.s.year });
        let nw = self.net_worth();
        let unit = (self.cdef().cost * 1000.0).max(1.0);
        let children = self.s.people.iter().filter(|p| p.kind == "child").count();
        let married = self.s.people.iter().any(|p| p.alive && p.kind == "spouse");
        let score = (self.s.age as i64) * 20 + (nw.max(0) as f64 / unit).round() as i64 + children as i64 * 15 + self.s.fame as i64 + self.s.edu_level as i64 * 25;
        let cause_s = cause.to_string();
        let d_age = self.s.age;
        let d_year = self.s.year;
        self.diary_msg("death", &[("cause", cause_s.clone())]);
        let (last_career, last_level) = match &last_job {
            Some(j) => (Some(j.career.clone()), j.level),
            None => (self.last_career(), self.last_career_level()),
        };
        self.s.summary = Some(Summary {
            age: d_age,
            year: d_year,
            cause: cause_s,
            net_worth: nw,
            score,
            generation: self.s.generation,
            children,
            married,
            career: last_career,
            career_level: last_level,
            edu_level: self.s.edu_level,
        });
    }

    fn last_career(&self) -> Option<String> {
        self.s.flags.iter().find_map(|f| f.strip_prefix("job_").map(|s| s.to_string()))
    }

    fn last_career_level(&self) -> u8 {
        self.s.flags.iter().filter_map(|f| f.strip_prefix("joblevel_").and_then(|s| s.parse::<u8>().ok())).max().unwrap_or(0)
    }

    // ------------------------------------------------------------------ eventos

    /// ¿Cumple esta vida las condiciones del evento ahora mismo? (Para tests
    /// de alcanzabilidad; el sorteo de eventos usa la misma función.)
    pub fn event_eligible(&self, ev: &EventDef) -> bool {
        self.eligible(ev)
    }

    fn eligible(&self, ev: &EventDef) -> bool {
        if self.s.jail_years > 0 {
            return false;
        }
        let stage = self.stage();
        if !ev.stage.is_empty() && !ev.stage.iter().any(|s| s == stage) {
            return false;
        }
        if !self.s.memory.is_available(ev, self.s.age) {
            return false;
        }
        if let Some(t) = &ev.target {
            if self.resolve_target(t).is_none() {
                return false;
            }
        }
        let Some(c) = &ev.cond else { return true };
        let age = self.s.age;
        if let Some([lo, hi]) = c.age {
            if age < lo || age > hi {
                return false;
            }
        }
        if let Some(st) = &c.stage {
            if !st.iter().any(|s| s == stage) {
                return false;
            }
        }
        if let Some(co) = &c.country {
            if !co.iter().any(|x| x == &self.s.country) {
                return false;
            }
        }
        if let Some(v) = c.happiness_min {
            if self.s.happiness < v {
                return false;
            }
        }
        if let Some(v) = c.happiness_max {
            if self.s.happiness > v {
                return false;
            }
        }
        if let Some(v) = c.health_min {
            if self.s.health < v {
                return false;
            }
        }
        if let Some(v) = c.health_max {
            if self.s.health > v {
                return false;
            }
        }
        if let Some(v) = c.intelligence_min {
            if self.s.intelligence < v {
                return false;
            }
        }
        if let Some(v) = c.intelligence_max {
            if self.s.intelligence > v {
                return false;
            }
        }
        if let Some(v) = c.appearance_min {
            if self.s.appearance < v {
                return false;
            }
        }
        if let Some(v) = c.appearance_max {
            if self.s.appearance > v {
                return false;
            }
        }
        if let Some(v) = c.reputation_min {
            if self.s.reputation < v {
                return false;
            }
        }
        if let Some(v) = c.reputation_max {
            if self.s.reputation > v {
                return false;
            }
        }
        if let Some(v) = c.fame_min {
            if self.s.fame < v {
                return false;
            }
        }
        if let Some(v) = c.fame_max {
            if self.s.fame > v {
                return false;
            }
        }
        if let Some(v) = c.money_min {
            if self.s.money < v {
                return false;
            }
        }
        if let Some(v) = c.money_max {
            if self.s.money > v {
                return false;
            }
        }
        if let Some(v) = c.edu_min {
            if self.s.edu_level < v {
                return false;
            }
        }
        if let Some(v) = c.job_min_level {
            match &self.s.job {
                Some(j) if j.level >= v => {}
                _ => return false,
            }
        }
        if let Some(v) = c.children_min {
            if self.s.people.iter().filter(|p| p.kind == "child").count() < v {
                return false;
            }
        }
        if let Some(v) = c.family_level_min {
            if self.s.family_level < v {
                return false;
            }
        }
        if let Some(v) = c.family_level_max {
            if self.s.family_level > v {
                return false;
            }
        }
        if let Some(v) = c.job_none {
            if (self.s.job.is_none()) != v {
                return false;
            }
        }
        if let Some(v) = c.job_any {
            if (self.s.job.is_some()) != v {
                return false;
            }
        }
        if let Some(v) = c.married {
            if self.has_kind("spouse") != v {
                return false;
            }
        }
        if let Some(v) = c.has_partner {
            if (self.has_kind("partner") || self.has_kind("spouse")) != v {
                return false;
            }
        }
        if let Some(v) = c.has_children {
            if self.has_kind("child") != v {
                return false;
            }
        }
        if let Some(v) = c.beca_activa {
            if self.s.beca.activa != v {
                return false;
            }
        }
        if let Some(ts) = &c.beca_tipo {
            if !ts.iter().any(|t| t == &self.s.beca.tipo) {
                return false;
            }
        }
        if let Some(ms) = &c.beca_motivo {
            if !ms.iter().any(|m| m == &self.s.beca.motivo) {
                return false;
            }
        }
        if let Some(v) = c.beca_racha_min {
            if self.s.beca.racha < v {
                return false;
            }
        }
        if let Some(v) = c.beca_anios_min {
            if self.s.beca.anos < v {
                return false;
            }
        }
        if let Some(v) = c.beca_devolver_min {
            if self.s.beca.devolver < v {
                return false;
            }
        }
        if let Some(v) = c.nota_min {
            if self.s.nota_media < v {
                return false;
            }
        }
        if let Some(v) = c.nota_max {
            if self.s.nota_media > v {
                return false;
            }
        }
        if let Some(v) = c.enrolled {
            if self.s.enroll.is_some() != v {
                return false;
            }
        }
        if let Some(careers) = &c.career {
            match &self.s.job {
                Some(j) if careers.iter().any(|x| x == &j.career) => {}
                _ => return false,
            }
        }
        if let Some(flags) = &c.flags {
            if !flags.iter().all(|f| self.s.flags.contains(f)) {
                return false;
            }
        }
        if let Some(flags) = &c.not_flags {
            if flags.iter().any(|f| self.s.flags.contains(f)) {
                return false;
            }
        }
        true
    }

    fn resolve_target(&self, target: &str) -> Option<(u32, String)> {
        let matches: Vec<&Person> = self
            .alive_people()
            .filter(|p| match target {
                "parent" => p.kind == "parent",
                "sibling" => p.kind == "sibling",
                "friend" => p.kind == "friend",
                "partner" => p.kind == "partner",
                "spouse" => p.kind == "spouse",
                "child" => p.kind == "child",
                "any" => matches!(p.kind.as_str(), "friend" | "partner" | "spouse" | "sibling" | "child" | "parent"),
                _ => false,
            })
            .collect();
        if matches.is_empty() {
            return None;
        }
        Some((matches[0].id, matches[0].name.clone()))
    }

    fn push_pending(&mut self, ev: &EventDef) {
        let (target_id, target_name) = match &ev.target {
            Some(t) => {
                let list: Vec<(u32, String)> = self
                    .alive_people()
                    .filter(|p| match t.as_str() {
                        "parent" => p.kind == "parent",
                        "sibling" => p.kind == "sibling",
                        "friend" => p.kind == "friend",
                        "partner" => p.kind == "partner",
                        "spouse" => p.kind == "spouse",
                        "child" => p.kind == "child",
                        "any" => matches!(p.kind.as_str(), "friend" | "partner" | "spouse" | "sibling" | "child" | "parent"),
                        _ => false,
                    })
                    .map(|p| (p.id, p.name.clone()))
                    .collect();
                if list.is_empty() {
                    (None, None)
                } else {
                    let idx = (self.s.rng.next_u64() % list.len() as u64) as usize;
                    (Some(list[idx].0), Some(list[idx].1.clone()))
                }
            }
            None => (None, None),
        };
        let uid = self.s.next_uid;
        self.s.next_uid += 1;
        self.s.pending.push(PendingEvent { uid, event_id: ev.id.clone(), target_id, target_name });
    }

    fn queue_events(&mut self, events: &[EventDef]) {
        let base: Vec<&EventDef> = events.iter().filter(|e| self.eligible(e)).collect();
        if base.is_empty() {
            return;
        }
        let slot_chance = [0.86, 0.42, 0.2];
        let mut picked: HashSet<String> = HashSet::new();
        let mut chosen: Vec<&EventDef> = Vec::new();
        for (slot, &base_chance) in slot_chance.iter().enumerate() {
            let pool: Vec<&EventDef> = base.iter().filter(|e| !picked.contains(&e.id)).cloned().collect();
            if pool.is_empty() {
                break;
            }
            let Some(ev) = weighted_pick(&pool, &mut self.s.rng) else { break };
            let rarity_factor = match ev.rarity.as_str() {
                "epic" => 0.5,
                "rare" => 0.72,
                _ => 1.0,
            };
            let cond_chance = ev.cond.as_ref().and_then(|c| c.chance).unwrap_or(1.0);
            let p = (base_chance * rarity_factor * cond_chance).clamp(0.0, 0.95);
            if self.s.rng.chance(p) {
                picked.insert(ev.id.clone());
                chosen.push(ev);
            } else if slot == 0 {
                // un segundo intento para que un año rara vez quede vacío
                let pool2: Vec<&EventDef> = base.iter().filter(|e| !picked.contains(&e.id)).cloned().collect();
                if let Some(ev2) = weighted_pick(&pool2, &mut self.s.rng) {
                    let rf = match ev2.rarity.as_str() {
                        "epic" => 0.5,
                        "rare" => 0.72,
                        _ => 1.0,
                    };
                    let cc = ev2.cond.as_ref().and_then(|c| c.chance).unwrap_or(1.0);
                    if self.s.rng.chance((0.55 * rf * cc).clamp(0.0, 0.9)) {
                        picked.insert(ev2.id.clone());
                        chosen.push(ev2);
                    }
                }
            }
        }
        for ev in chosen {
            self.push_pending(ev);
        }
    }

    pub fn choose(&mut self, index: usize, events: &[EventDef]) -> Result<(), String> {
        if !self.s.alive {
            return Err("Esta vida ya terminó".into());
        }
        let Some(pe) = self.s.pending.first().cloned() else {
            return Err("No hay ninguna decisión pendiente".into());
        };
        let Some(ev) = events.iter().find(|e| e.id == pe.event_id) else {
            // evento desconocido: lo quitamos para no bloquear la partida
            self.s.pending.remove(0);
            return Ok(());
        };
        if index >= ev.options.len() {
            return Err("Opción inválida".into());
        }
        self.s.pending.remove(0);
        let fx = ev.options[index].fx.clone();
        self.apply_fx(&fx, pe.target_id);
        self.s.memory.remember(&ev.id, self.s.age);
        self.diary_event(&ev.id, index, pe.target_name.as_deref());

        for ch in &fx.chain {
            if self.s.rng.chance(ch.chance) {
                if let Some(def) = events.iter().find(|e| e.id == ch.id) {
                    if self.eligible(def) && self.s.jail_years == 0 {
                        self.push_pending(def);
                    }
                }
            }
        }

        if self.s.alive {
            if self.s.health <= 0 {
                let cause = if self.s.addiction > 40 { "addiction" } else { "illness" };
                self.finalize_death(cause);
            } else if self.s.year_risk > 0.0 && self.s.rng.chance(self.s.year_risk.min(0.9)) {
                let cause = if self.s.jail_years > 0 { "violence" } else { "accident" };
                self.finalize_death(cause);
            }
        }
        self.clamp_stats();
        Ok(())
    }

    fn apply_fx(&mut self, fx: &Fx, target_id: Option<u32>) {
        self.s.happiness += fx.happiness;
        self.s.health += fx.health;
        self.s.intelligence += fx.intelligence;
        self.s.appearance += fx.appearance;
        self.s.reputation += fx.reputation;
        self.s.fame += fx.fame;
        if fx.money != 0 {
            self.add_money(self.pts(fx.money));
        }
        if fx.rel_all != 0 {
            for p in self.s.people.iter_mut().filter(|p| p.alive) {
                p.relation = (p.relation + fx.rel_all).clamp(0, 100);
            }
        }
        for (kind, delta) in &fx.rel_kind {
            match kind.as_str() {
                "any" => {
                    if let Some(tid) = target_id {
                        for p in self.s.people.iter_mut().filter(|p| p.alive && p.id == tid) {
                            p.relation = (p.relation + delta).clamp(0, 100);
                        }
                    } else {
                        for p in self.s.people.iter_mut().filter(|p| p.alive) {
                            p.relation = (p.relation + delta).clamp(0, 100);
                        }
                    }
                }
                k => {
                    for p in self.s.people.iter_mut().filter(|p| p.alive && p.kind == k) {
                        p.relation = (p.relation + delta).clamp(0, 100);
                    }
                }
            }
        }
        for f in &fx.flags {
            self.s.flags.insert(f.clone());
        }
        for f in &fx.unflags {
            self.s.flags.remove(f);
        }
        self.s.addiction = (self.s.addiction + fx.addiction).clamp(0, 100);
        self.s.year_risk += fx.death_risk.max(0.0);
        if fx.jail_years > 0 {
            let was_free = self.s.jail_years == 0;
            self.s.jail_years = self.s.jail_years.max(fx.jail_years);
            self.s.job = None;
            self.s.enroll = None;
            if was_free {
                let years = self.s.jail_years.to_string();
                self.s.flags.insert("been_jailed".into());
                self.diary_msg("sentenced", &[("years", years)]);
            }
        }
        for op in &fx.ops {
            match op.as_str() {
                "promotion" => self.promote(),
                "fired" => {
                    if let Some(job) = self.s.job.clone() {
                        self.s.job = None;
                        self.s.happiness -= 8;
                        self.diary_msg("fired", &[("career", job.career)]);
                    }
                }
                "partner" => self.op_partner(),
                "marry" => {
                    if !self.has_kind("partner") && !self.has_kind("spouse") {
                        self.op_partner();
                    }
                    let idx = self.s.people.iter().position(|p| p.alive && p.kind == "partner");
                    if let Some(i) = idx {
                        self.s.people[i].kind = "spouse".into();
                        self.s.people[i].role.clear();
                        self.s.people[i].relation = (self.s.people[i].relation + 10).clamp(0, 100);
                        let name = self.s.people[i].name.clone();
                        self.s.happiness += 8;
                        self.diary_msg("married", &[("name", name)]);
                    }
                }
                "child" => {
                    if self.has_kind("partner") || self.has_kind("spouse") {
                        let sex = if self.s.rng.chance(0.5) { "m" } else { "f" };
                        let name = self.random_name_for(sex);
                        self.new_person("child", "", name.clone(), 0, 90);
                        self.s.happiness += 6;
                        self.diary_msg("child_born", &[("name", name)]);
                    }
                }
                "divorce" => {
                    let idx = self.s.people.iter().position(|p| p.alive && (p.kind == "spouse" || p.kind == "partner"));
                    if let Some(i) = idx {
                        let person = self.s.people.remove(i);
                        self.s.happiness -= 12;
                        let fee = self.pts(1500);
                        self.add_money(-fee);
                        self.diary_msg("divorced", &[("name", person.name)]);
                    }
                }
                "rehab" => {
                    if self.s.addiction > 0 {
                        self.s.addiction = 0;
                        self.add_money(-self.pts(150));
                        self.diary_msg("rehab", &[]);
                    }
                }
                "beca_solicitar" => {
                    let _ = self.try_apply_beca();
                }
                "beca_reclamar" => {
                    let _ = self.try_appeal_beca();
                }
                "beca_devolver" => {
                    self.pagar_devolucion();
                }
                _ => {}
            }
        }
        self.clamp_stats();
    }

    fn op_partner(&mut self) {
        if self.has_kind("partner") || self.has_kind("spouse") {
            return;
        }
        let want = if self.s.sex == "m" { "f" } else { "m" };
        let name = self.random_name_for(want);
        let age = (self.s.age as i32 + self.s.rng.range(-3, 3) as i32).max(18);
        let rel = self.s.rng.range(72, 88) as i32;
        self.new_person("partner", "", name.clone(), age, rel);
        self.s.happiness += 5;
        self.diary_msg("partner", &[("name", name)]);
    }

    // ------------------------------------------------------------------ acciones

    // ------------------------------------------------------------------ beca MEC

    fn beca_tipo_solicitado(&self) -> Option<&'static str> {
        if let Some(en) = &self.s.enroll {
            if let Some(p) = program(&en.program) {
                return match p.level {
                    3 => Some("fp"),
                    4 => Some("grado"),
                    5 => Some("master"),
                    6 => Some("doctorado"),
                    _ => None,
                };
            }
        }
        if (16..=17).contains(&self.s.age) && self.s.edu_level >= 1 && self.s.edu_level < 2 {
            return Some("bachillerato");
        }
        None
    }

    /// ¿Se puede pedir la beca ahora? (estudios que la admiten, sin beca activa y sin solicitud este curso)
    pub fn beca_solicitable(&self) -> bool {
        self.s.alive
            && !self.s.retired
            && self.s.jail_years == 0
            && self.beca_tipo_solicitado().is_some()
            && !self.s.beca.activa
            && self.s.beca.solicitada_curso != Some(self.s.year)
            && self.s.beca.reclamada_curso != Some(self.s.year)
    }

    /// ¿Se puede reclamar la denegación de este curso?
    pub fn beca_reclamable(&self) -> bool {
        self.s.alive
            && self.s.jail_years == 0
            && !self.s.beca.activa
            && self.s.beca.solicitada_curso == Some(self.s.year)
            && self.s.beca.reclamada_curso != Some(self.s.year)
            && matches!(self.s.beca.motivo.as_str(), "renta" | "nota" | "papeleo")
            && self.beca_tipo_solicitado().is_some()
    }

    /// Renta (0 = alta, 1 = baja). Mientras se depende de la familia cuenta la del
    /// hogar de origen; con trabajo propio cuenta el ingreso anual.
    fn renta_score(&self) -> f64 {
        let dependiente = self.s.age <= 25 && self.s.job.is_none();
        if dependiente {
            match self.s.family_level {
                0 => 1.0,
                1 => 0.80,
                2 => 0.50,
                3 => 0.20,
                _ => 0.05,
            }
        } else {
            let ingreso = self.s.job.as_ref().map(|j| self.salary_for(&j.career, j.level)).unwrap_or(0) as f64;
            let puntos = ingreso / (10.0 * self.cdef().cost);
            (1.0 - (puntos - 300.0) / 900.0).clamp(0.0, 1.0)
        }
    }

    fn nota_para_beca(&self) -> i32 {
        if self.s.nota_media > 0 {
            self.s.nota_media
        } else {
            self.s.grade
        }
    }

    fn nota_minima(tipo: &str) -> i32 {
        match tipo {
            "bachillerato" | "fp" => 55,
            "grado" => 60,
            _ => 62,
        }
    }

    fn cuantia_beca(&self, tipo: &str, renta: f64, nota: i32) -> i64 {
        let Some((fija, var_max)) = beca_tabla(tipo) else { return 0 };
        let expediente = ((nota - 50) as f64 / 40.0).clamp(0.0, 1.0);
        let variable = var_max as f64 * (0.55 * renta + 0.45 * expediente);
        self.pts((fija as f64 + variable).round() as i64)
    }

    fn conceder_beca(&mut self, tipo: &str, cuantia: i64) {
        let year = self.s.year;
        self.s.beca.activa = true;
        self.s.beca.tipo = tipo.to_string();
        self.s.beca.cuantia = cuantia;
        self.s.beca.concedida_curso = year;
        self.s.beca.ultima_concesion = Some(year);
        self.s.beca.motivo = "concedida".to_string();
        self.s.flags.insert("beca_concedida".into());
        self.s.happiness += 4;
        self.diary_msg("beca_concedida", &[("tipo", tipo.to_string()), ("cuantia", cuantia.to_string())]);
    }

    fn denegar_beca(&mut self, motivo: &str, nota: i32, nota_min: i32) {
        self.s.beca.motivo = motivo.to_string();
        self.s.beca.por_decimas = motivo == "nota" && nota + 5 >= nota_min;
        self.s.flags.insert("beca_denegada".into());
        if self.s.beca.por_decimas {
            self.s.flags.insert("beca_por_decimas".into());
        }
        self.s.happiness -= 3;
        self.diary_msg("beca_denegada", &[("motivo", motivo.to_string())]);
    }

    fn try_apply_beca(&mut self) -> Result<(), String> {
        if !self.s.alive {
            return Err("Esta vida ya terminó".into());
        }
        if self.s.retired {
            return Err("A tu edad ya no hay beca MEC".into());
        }
        if self.s.jail_years > 0 {
            return Err("Estás en prisión".into());
        }
        let Some(tipo) = self.beca_tipo_solicitado() else {
            return Err("Solo se puede pedir beca en Bachillerato, FP o universidad".into());
        };
        if self.s.beca.activa {
            return Err("Ya cobras una beca este curso".into());
        }
        if self.s.beca.solicitada_curso == Some(self.s.year) {
            return Err("Ya pediste la beca este curso. La ventana se cerró".into());
        }
        if self.s.beca.reclamada_curso == Some(self.s.year) {
            return Err("Ya reclamaste este curso".into());
        }
        let year = self.s.year;
        self.s.beca.solicitada_curso = Some(year);
        self.s.beca.tipo_solicitado = tipo.to_string();
        self.s.beca.por_decimas = false;
        let renta = self.renta_score();
        let nota = self.nota_para_beca();
        let nota_min = Self::nota_minima(tipo);
        if renta < 0.40 {
            self.denegar_beca("renta", nota, nota_min);
            return Ok(());
        }
        if nota < nota_min {
            self.denegar_beca("nota", nota, nota_min);
            return Ok(());
        }
        // Suerte: retrasos y errores de papeleo.
        if self.s.rng.chance(0.14) {
            self.denegar_beca("papeleo", nota, nota_min);
            return Ok(());
        }
        let cuantia = self.cuantia_beca(tipo, renta, nota);
        self.conceder_beca(tipo, cuantia);
        Ok(())
    }

    fn try_appeal_beca(&mut self) -> Result<(), String> {
        if !self.s.alive {
            return Err("Esta vida ya terminó".into());
        }
        if self.s.jail_years > 0 {
            return Err("Estás en prisión".into());
        }
        if self.s.beca.activa {
            return Err("Ya tienes la beca concedida".into());
        }
        let year = self.s.year;
        if self.s.beca.solicitada_curso != Some(year) || self.s.beca.reclamada_curso == Some(year) {
            return Err("No hay ninguna solicitud de este curso que reclamar".into());
        }
        let Some(tipo) = self.beca_tipo_solicitado() else {
            return Err("Solo se puede reclamar beca en Bachillerato, FP o universidad".into());
        };
        self.s.beca.reclamada_curso = Some(year);
        let motivo = self.s.beca.motivo.clone();
        let renta = self.renta_score();
        let nota = self.nota_para_beca();
        let p = match motivo.as_str() {
            "papeleo" => 0.55,
            "renta" => 0.30,
            "nota" => {
                if self.s.beca.por_decimas {
                    0.40
                } else {
                    0.20
                }
            }
            _ => return Err("La solicitud no se puede reclamar".into()),
        };
        self.s.flags.insert("beca_reclamada".into());
        if self.s.rng.chance(p) {
            let cuantia = self.cuantia_beca(tipo, renta, nota) * 9 / 10;
            self.conceder_beca(tipo, cuantia);
            self.diary_msg("beca_reclamada", &[("resultado", "si".to_string())]);
        } else {
            self.s.flags.insert("beca_denegada".into());
            self.s.happiness -= 2;
            self.diary_msg("beca_reclamada", &[("resultado", "no".to_string())]);
        }
        Ok(())
    }

    /// Paga de una vez lo que quede por devolver, si hay dinero.
    fn pagar_devolucion(&mut self) -> i64 {
        if self.s.beca.devolver <= 0 {
            return 0;
        }
        let pay = self.s.beca.devolver.min(self.s.money);
        if pay > 0 {
            self.s.money -= pay;
            self.s.beca.devolver -= pay;
        }
        if self.s.beca.devolver <= 5 {
            self.s.beca.devolver = 0;
            if !self.s.flags.contains("beca_devuelta") {
                self.s.flags.insert("beca_devuelta".into());
                self.diary_msg("beca_devuelta", &[]);
            }
        }
        pay
    }

    pub fn apply_scholarship(&mut self) -> Result<(), String> {
        self.require_idle()?;
        self.try_apply_beca()
    }

    pub fn appeal_scholarship(&mut self) -> Result<(), String> {
        self.require_idle()?;
        self.try_appeal_beca()
    }

    pub fn repay_scholarship(&mut self) -> Result<(), String> {
        self.require_idle()?;
        if self.s.beca.devolver <= 0 {
            return Err("No tienes ninguna beca que devolver".into());
        }
        if self.s.money <= 0 {
            return Err("No tienes dinero para devolver la beca".into());
        }
        self.pagar_devolucion();
        Ok(())
    }

    pub fn activity(&mut self, id: &str) -> Result<(), String> {
        self.require_idle()?;
        if self.s.actions_left == 0 {
            return Err("Ya hiciste las actividades de este año".into());
        }
        let age = self.s.age;
        let (cost_points, d_happy, d_health, d_int, d_app, d_rep): (i64, i32, i32, i32, i32, i32) = match id {
            "study" => {
                if age < 6 {
                    return Err("Todavía eres muy pequeño para estudiar".into());
                }
                (0, -1, 0, if age <= 25 { 4 } else { 2 }, 0, 0)
            }
            "gym" => {
                if age < 14 {
                    return Err("El gimnasio es para los mayores".into());
                }
                (30, 1, 3, 0, 2, 0)
            }
            "doctor" => (80, 0, if age >= 50 { 11 } else { 7 }, 0, 0, 0),
            "night_out" => {
                if age < 16 {
                    return Err("Aún no tienes edad para salir de noche".into());
                }
                (60, 7, -1, 0, 1, 2)
            }
            "travel" => (if age < 18 { 0 } else { 300 }, if age < 18 { 8 } else { 10 }, 0, 2, 0, 1),
            "leisure" => (25, 5, 1, 0, 0, 0),
            "hobby" => (35, 4, 0, 1, 2, 0),
            "meditate" => {
                if age < 10 {
                    return Err("Meditar requiere un poco de paciencia".into());
                }
                (0, 3, 1, 0, 0, 0)
            }
            _ => return Err("Actividad desconocida".into()),
        };
        let cost = self.pts(cost_points);
        if self.s.money < cost {
            return Err("No tienes dinero suficiente".into());
        }
        self.s.money -= cost;
        self.s.happiness += d_happy;
        self.s.health += d_health;
        self.s.intelligence += d_int;
        self.s.appearance += d_app;
        self.s.reputation += d_rep;
        if id == "doctor" && self.s.addiction > 0 {
            self.s.addiction = (self.s.addiction - 12).max(0);
        }
        self.clamp_stats();
        self.s.actions_left -= 1;
        Ok(())
    }

    pub fn person_action(&mut self, pid: u32, action: &str) -> Result<(), String> {
        self.require_idle()?;
        let cost = self.pts(25);
        let Some(i) = self.s.people.iter().position(|p| p.id == pid && p.alive) else {
            return Err("Esa persona ya no está".into());
        };
        if self.s.people[i].action_year == Some(self.s.year) {
            return Err("Ya compartiste tiempo con esta persona este año".into());
        }
        match action {
            "talk" => {
                self.s.people[i].relation = (self.s.people[i].relation + 5).clamp(0, 100);
                self.s.happiness += 2;
            }
            "gift" => {
                if self.s.money < cost {
                    return Err("No tienes dinero para un regalo".into());
                }
                self.s.money -= cost;
                self.s.people[i].relation = (self.s.people[i].relation + 9).clamp(0, 100);
                self.s.happiness += 1;
            }
            "argue" => {
                self.s.people[i].relation = (self.s.people[i].relation - 8).clamp(0, 100);
                self.s.happiness -= 1;
            }
            "help" => {
                self.s.people[i].relation = (self.s.people[i].relation + 7).clamp(0, 100);
                self.s.happiness += 3;
            }
            _ => return Err("Acción desconocida".into()),
        }
        self.s.people[i].action_year = Some(self.s.year);
        self.clamp_stats();
        Ok(())
    }

    fn require_idle(&self) -> Result<(), String> {
        if !self.s.alive {
            return Err("Esta vida ya terminó".into());
        }
        if !self.s.pending.is_empty() {
            return Err("Primero resuelve la decisión pendiente".into());
        }
        if self.s.interview.is_some() {
            return Err("Termina la entrevista en curso".into());
        }
        if self.s.jail_years > 0 {
            return Err("Estás en prisión".into());
        }
        Ok(())
    }

    pub fn start_interview(&mut self, career_id: &str) -> Result<Vec<u8>, String> {
        self.require_idle()?;
        if self.s.last_apply_year == Some(self.s.year) {
            return Err("Ya hiciste una entrevista este año".into());
        }
        if self.s.retired {
            return Err("Estás jubilado".into());
        }
        if self.s.enroll.is_some() {
            return Err("Termina o deja los estudios antes de trabajar".into());
        }
        if self.s.age < 16 {
            return Err("Demasiado joven para trabajar".into());
        }
        let Some(def) = career(career_id) else {
            return Err("Profesión desconocida".into());
        };
        if self.s.age < 18 && self.s.edu_level < 2 && def.req_edu >= 2 {
            return Err("Necesitas terminar la secundaria".into());
        }
        if self.s.edu_level < def.req_edu {
            return Err("No tienes el nivel de estudios necesario".into());
        }
        if let Some(prog) = def.req_program {
            if !self.s.flags.contains(&format!("grad_{prog}")) {
                return Err("Necesitas la titulación adecuada".into());
            }
        }
        let mut qs: Vec<u8> = (0..QUESTION_SCORES.len() as u8).collect();
        self.s.rng.shuffle(&mut qs);
        qs.truncate(3);
        self.s.interview = Some(InterviewState { career: career_id.to_string(), questions: qs.clone() });
        Ok(qs)
    }

    pub fn cancel_interview(&mut self) {
        self.s.interview = None;
    }

    pub fn answer_interview(&mut self, answers: &[u8]) -> Result<bool, String> {
        let Some(iv) = self.s.interview.clone() else {
            return Err("No hay ninguna entrevista en curso".into());
        };
        if answers.len() != iv.questions.len() {
            return Err("Responde a todas las preguntas".into());
        }
        let def = career(&iv.career).ok_or("Profesión desconocida")?;
        let mut score = 0.0;
        for (i, q) in iv.questions.iter().enumerate() {
            let a = answers[i] as usize;
            if a > 2 {
                return Err("Respuesta inválida".into());
            }
            score += QUESTION_SCORES[*q as usize][a] as f64;
        }
        let bonus = self.s.intelligence as f64 / 60.0
            + self.s.appearance as f64 / 80.0
            + self.s.reputation as f64 / 80.0
            + self.s.edu_level as f64 * 0.2
            + self.stat(def.key_stat) as f64 / 80.0
            - 1.35;
        let threshold = 3.3 + def.difficulty;
        let hired = score + bonus + 0.6 >= threshold;
        self.s.interview = None;
        self.s.last_apply_year = Some(self.s.year);
        if hired {
            self.s.job = Some(JobState { career: iv.career.clone(), level: 0, years: 0, performance: 55 });
            self.s.flags.insert(format!("job_{}", iv.career));
            self.s.flags.insert("joblevel_0".into());
            self.s.happiness += 5;
            self.s.reputation += 1;
            self.s.low_perf_years = 0;
            self.diary_msg("hired", &[("career", iv.career)]);
        } else {
            self.s.happiness -= 3;
            self.diary_msg("rejected", &[("career", iv.career)]);
        }
        self.clamp_stats();
        Ok(hired)
    }

    pub fn enroll(&mut self, program_id: &str) -> Result<(), String> {
        self.require_idle()?;
        if self.s.enroll.is_some() {
            return Err("Ya estás estudiando".into());
        }
        if self.s.job.is_some() {
            return Err("Deja el trabajo antes de matricularte".into());
        }
        if self.s.retired {
            return Err("A tu edad ya se estudia por gusto, no por título".into());
        }
        let Some(prog) = program(program_id) else {
            return Err("Programa desconocido".into());
        };
        if self.s.age < 16 {
            return Err("Demasiado joven para estudios superiores".into());
        }
        if prog.level >= 4 && self.s.age < 17 {
            return Err("Termina primero la secundaria".into());
        }
        if self.s.edu_level < prog.req_edu {
            return Err("No cumples los requisitos de acceso".into());
        }
        if self.s.intelligence < prog.req_int {
            return Err("Tu nota de acceso no llega".into());
        }
        if self.s.health < prog.req_health {
            return Err("No pasas el reconocimiento médico".into());
        }
        if prog.id == "doctorate" && self.s.edu_level < 5 {
            return Err("El doctorado requiere un máster".into());
        }
        self.s.grade = 60;
        self.s.aprobadas_curso = 0;
        self.s.suspensas_curso = 0;
        let nuevo_tipo = match prog.level {
            3 => "fp",
            4 => "grado",
            5 => "master",
            _ => "doctorado",
        };
        if self.s.beca.activa && self.s.beca.tipo != nuevo_tipo {
            self.s.beca.activa = false;
            self.s.scholarship = false;
            self.s.beca.racha = 0;
            self.s.beca.motivo = "fin_etapa".into();
            self.diary_msg("beca_fin", &[]);
        }
        self.s.enroll = Some(EnrollState { program: prog.id.to_string(), years_left: prog.years });
        self.diary_msg("enrolled", &[("program", prog.id.to_string()), ("years", prog.years.to_string())]);
        Ok(())
    }

    pub fn dropout(&mut self) -> Result<(), String> {
        self.require_idle()?;
        if self.s.enroll.is_none() {
            return Err("No estás estudiando".into());
        }
        let program = self.s.enroll.take().map(|e| e.program).unwrap_or_default();
        if self.s.beca.activa {
            self.lose_beca("abandono");
        }
        self.s.happiness -= 4;
        self.diary_msg("dropout", &[("program", program)]);
        Ok(())
    }

    // ------------------------------------------------------------------ beca MEC

    fn lose_beca(&mut self, motivo: &str) {
        let was = self.s.beca.activa;
        self.s.beca.activa = false;
        self.s.scholarship = false;
        self.s.beca.motivo = motivo.to_string();
        self.s.beca.racha = 0;
        let mut devolver = 0i64;
        if was && self.s.beca.tipo != "bachillerato" && self.s.beca.cuantia > 0 {
            devolver = ((self.s.beca.cuantia as f64) * 0.5).round() as i64;
            self.s.beca.devolver += devolver;
            self.s.flags.insert("beca_devolucion".into());
        }
        self.s.flags.insert("beca_perdida".into());
        self.s.happiness -= 6;
        self.diary_msg("beca_perdida", &[("motivo", motivo.to_string()), ("devolver", devolver.to_string())]);
    }

    pub fn buy(&mut self, what: &str) -> Result<(), String> {
        self.require_idle()?;
        match what {
            "house" => {
                if self.s.house >= 4 {
                    return Err("Ya vives en la mansión más grande del país".into());
                }
                let tier = self.s.house + 1;
                let price = self.pts(HOUSE_PRICES[(tier - 1) as usize]);
                if self.s.money < price {
                    return Err("No te llega el dinero".into());
                }
                let old = if self.s.house > 0 { self.pts(HOUSE_PRICES[(self.s.house - 1) as usize]) * 85 / 100 } else { 0 };
                self.s.money -= price;
                self.s.money += old;
                self.s.house = tier;
                self.s.happiness += 6;
                self.diary_msg("bought_house", &[("home", tier.to_string())]);
            }
            "car" => {
                if self.s.car >= 3 {
                    return Err("Tu garaje ya está completo".into());
                }
                let tier = self.s.car + 1;
                let price = self.pts(CAR_PRICES[(tier - 1) as usize]);
                if self.s.money < price {
                    return Err("No te llega el dinero".into());
                }
                let old = if self.s.car > 0 { self.pts(CAR_PRICES[(self.s.car - 1) as usize]) * 55 / 100 } else { 0 };
                self.s.money -= price;
                self.s.money += old;
                self.s.car = tier;
                self.s.appearance += 2;
                self.s.happiness += 4;
                self.diary_msg("bought_car", &[("car", tier.to_string())]);
            }
            "business_small" | "business_large" => {
                if self.s.business > 0 {
                    return Err("Ya tienes un negocio en marcha".into());
                }
                let pts_cost = if what == "business_small" { BUSINESS_SMALL } else { BUSINESS_LARGE };
                let price = self.pts(pts_cost);
                if self.s.money < price {
                    return Err("No te llega el dinero".into());
                }
                self.s.money -= price;
                self.s.business = price;
                self.s.reputation += 3;
                self.s.happiness += 4;
                self.diary_msg("bought_business", &[("biz", what.to_string())]);
            }
            _ => return Err("Compra desconocida".into()),
        }
        self.clamp_stats();
        Ok(())
    }

    pub fn invest(&mut self, kind: &str, pct: i32) -> Result<(), String> {
        self.require_idle()?;
        if pct == 0 || pct.abs() > 100 {
            return Err("Porcentaje inválido".into());
        }
        let pct = pct as i64;
        match kind {
            "stocks" | "crypto" => {
                if pct > 0 {
                    let amount = self.s.money * pct / 100;
                    if amount <= 0 {
                        return Err("No tienes dinero para invertir".into());
                    }
                    self.s.money -= amount;
                    if kind == "stocks" {
                        self.s.stocks += amount;
                    } else {
                        self.s.crypto += amount;
                    }
                } else {
                    let frac = -pct;
                    if kind == "stocks" {
                        let amount = self.s.stocks * frac / 100;
                        if amount <= 0 {
                            return Err("No tienes acciones que vender".into());
                        }
                        self.s.stocks -= amount;
                        self.s.money += amount;
                    } else {
                        let amount = self.s.crypto * frac / 100;
                        if amount <= 0 {
                            return Err("No tienes cripto que vender".into());
                        }
                        self.s.crypto -= amount;
                        self.s.money += amount;
                    }
                }
            }
            _ => return Err("Inversión desconocida".into()),
        }
        Ok(())
    }

    pub fn loan(&mut self, amount: i64) -> Result<(), String> {
        self.require_idle()?;
        if amount <= 0 {
            return Err("Cantidad inválida".into());
        }
        let limit = self.loan_limit();
        if limit <= 0 {
            return Err("El banco no te concede crédito sin un empleo".into());
        }
        if self.s.debt + amount > limit {
            return Err("El banco no te concede tanto crédito".into());
        }
        self.s.debt += amount;
        self.s.money += amount;
        self.diary_msg("loan", &[("amount", amount.to_string())]);
        Ok(())
    }

    pub fn repay(&mut self, amount: i64) -> Result<(), String> {
        self.require_idle()?;
        if amount <= 0 {
            return Err("Cantidad inválida".into());
        }
        let pay = amount.min(self.s.debt).min(self.s.money);
        if pay <= 0 {
            return Err("No tienes dinero para pagar la deuda".into());
        }
        self.s.money -= pay;
        self.s.debt -= pay;
        Ok(())
    }

    // ------------------------------------------------------------------ legado

    pub fn legacy(&mut self, child_id: u32) -> Result<Game, String> {
        if self.s.alive {
            return Err("Solo puedes continuar con un hijo cuando la vida ha terminado".into());
        }
        let children: Vec<Person> = self.s.people.iter().filter(|p| p.kind == "child" && p.alive).cloned().collect();
        let child = children.iter().find(|p| p.id == child_id).cloned().ok_or("Ese hijo no existe")?;
        let share = 0.6 / (children.len().max(1) as f64);
        let estate = (self.net_worth().max(0) as f64 * share).round() as i64;
        let gen = self.s.generation + 1;
        let seed = format!("{}-legacy-{}", self.s.seed, gen);
        let mut rng = Rng::from_label(&seed);
        let group = country(&self.s.country).names;
        let (_, _, surnames) = name_pool(group);
        let _ = surnames;
        let sex = if rng.chance(0.5) { "m".to_string() } else { "f".to_string() };
        let fam = if estate >= self.pts(12000) {
            4
        } else if estate >= self.pts(2500) {
            3
        } else if estate >= self.pts(250) {
            2
        } else if estate >= self.pts(30) {
            1
        } else {
            0
        };
        let mut s = GameState {
            version: STATE_VERSION,
            seed: seed.clone(),
            rng,
            year: self.s.year,
            age: 0,
            alive: true,
            name: child.name.clone(),
            surname: self.s.surname.clone(),
            sex,
            country: self.s.country.clone(),
            family_level: fam,
            generation: gen,
            challenge: None,
            daily: self.s.daily.clone(),
            happiness: 70,
            health: 88,
            intelligence: 42,
            appearance: 50,
            reputation: (self.s.reputation / 2 + 20).clamp(20, 85),
            fame: (self.s.fame * 3 / 5).clamp(0, 100),
            money: estate,
            addiction: 0,
            jail_years: 0,
            retired: false,
            pension: 0,
            job: None,
            years_worked: 0,
            edu_level: 0,
            enroll: None,
            grade: 60,
            student_debt: 0,
            scholarship: false,
            beca: BecaState::default(),
            nota_media: 0,
            cursos_cursados: 0,
            aprobadas_curso: 0,
            suspensas_curso: 0,
            creditos_aprobados: 0,
            creditos_suspensos: 0,
            house: 0,
            car: 0,
            stocks: 0,
            crypto: 0,
            business: 0,
            debt: 0,
            cycle: 1.0,
            actions_left: 2,
            people: Vec::new(),
            next_person_id: 1,
            next_uid: 1,
            flags: BTreeSet::new(),
            memory: EventMemory::default(),
            pending: Vec::new(),
            diary: Vec::new(),
            death: None,
            year_risk: 0.0,
            low_perf_years: 0,
            last_apply_year: None,
            interview: None,
            summary: None,
        };
        s.intelligence = s.rng.range(38, 64) as i32;
        s.appearance = s.rng.range(40, 66) as i32;
        let mut game = Game { s };
        game.s.flags.insert("legacy".into());
        let cc = game.s.country.clone();
        game.diary_msg("legacy_birth", &[("country", cc), ("generation", gen.to_string())]);
        Ok(game)
    }

    // ------------------------------------------------------------------ guardado y vista

    pub fn save(&self) -> String {
        json!({ "version": STATE_VERSION, "state": self.s }).to_string()
    }

    pub fn load(json_str: &str) -> Result<Game, String> {
        let v: Value = serde_json::from_str(json_str).map_err(|e| format!("Guardado corrupto: {e}"))?;
        let version = v.get("version").and_then(|x| x.as_u64()).unwrap_or(0);
        if version != STATE_VERSION as u64 {
            return Err(format!("Versión de guardado no soportada: {version}"));
        }
        let state_val = v.get("state").cloned().unwrap_or(v);
        let s: GameState = serde_json::from_value(state_val).map_err(|e| format!("Estado inválido: {e}"))?;
        Ok(Game { s })
    }

    pub fn view(&self) -> Value {
        let job = self.s.job.as_ref().map(|j| {
            let salary = self.salary_for(&j.career, j.level);
            let max_level = career(&j.career).map(|c| c.max_level).unwrap_or(0);
            json!({
                "career": j.career, "level": j.level, "max_level": max_level, "years": j.years,
                "performance": j.performance, "salary": salary,
                "net_salary": (salary as f64 * (1.0 - self.cdef().tax)).round() as i64
            })
        });
        let people: Vec<Value> = self
            .s
            .people
            .iter()
            .map(|p| {
                json!({
                    "id": p.id, "name": p.name, "kind": p.kind, "role": p.role, "age": p.age,
                    "relation": p.relation, "traits": p.traits, "alive": p.alive,
                    "action_done": p.action_year == Some(self.s.year)
                })
            })
            .collect();
        let pending: Vec<Value> = self
            .s
            .pending
            .iter()
            .map(|p| json!({ "uid": p.uid, "event_id": p.event_id, "target_name": p.target_name }))
            .collect();
        let diary: Vec<Value> = self
            .s
            .diary
            .iter()
            .map(|d| {
                json!({
                    "uid": d.uid, "age": d.age, "year": d.year, "kind": d.kind,
                    "event_id": d.event_id, "choice": d.choice, "msg": d.msg, "params": d.params
                })
            })
            .collect();
        let interview = self.s.interview.as_ref().map(|iv| json!({ "career": iv.career, "questions": iv.questions }));
        let can_legacy = !self.s.alive && self.s.people.iter().any(|p| p.kind == "child" && p.alive);
        json!({
            "version": STATE_VERSION,
            "seed": self.s.seed, "alive": self.s.alive, "year": self.s.year, "age": self.s.age,
            "stage": self.stage(), "name": self.s.name, "surname": self.s.surname, "sex": self.s.sex,
            "country": self.s.country, "family_level": self.s.family_level, "generation": self.s.generation,
            "challenge": self.s.challenge, "daily": self.s.daily,
            "stats": {
                "happiness": self.s.happiness, "health": self.s.health, "intelligence": self.s.intelligence,
                "appearance": self.s.appearance, "reputation": self.s.reputation, "fame": self.s.fame
            },
            "money": self.s.money, "net_worth": self.net_worth(), "addiction": self.s.addiction,
            "jail_years": self.s.jail_years, "retired": self.s.retired, "pension": self.s.pension,
            "years_worked": self.s.years_worked, "flags": self.s.flags.iter().cloned().collect::<Vec<_>>(),
            "job": job,
            "education": {
                "level": self.s.edu_level,
                "enroll": self.s.enroll.as_ref().map(|e| json!({"program": e.program, "years_left": e.years_left})),
                "grade": self.s.grade, "student_debt": self.s.student_debt, "scholarship": self.s.beca.activa,
                "beca": {
                    "activa": self.s.beca.activa, "tipo": self.s.beca.tipo, "cuantia": self.s.beca.cuantia,
                    "concedida_curso": self.s.beca.concedida_curso, "motivo": self.s.beca.motivo,
                    "anos": self.s.beca.anos, "racha": self.s.beca.racha, "devolver": self.s.beca.devolver,
                    "por_decimas": self.s.beca.por_decimas, "nota_media": self.s.nota_media,
                    "aprobadas_curso": self.s.aprobadas_curso, "suspensas_curso": self.s.suspensas_curso,
                    "creditos_aprobados": self.s.creditos_aprobados, "creditos_suspensos": self.s.creditos_suspensos,
                    "puede_solicitar": self.beca_solicitable(), "puede_reclamar": self.beca_reclamable()
                }
            },
            "assets": {
                "house": self.s.house, "car": self.s.car, "stocks": self.s.stocks, "crypto": self.s.crypto,
                "business": self.s.business, "debt": self.s.debt
            },
            "cycle": self.s.cycle,
            "actions_left": self.s.actions_left,
            "people": people,
            "pending": pending,
            "interview": interview,
            "diary": diary,
            "death": self.s.death,
            "summary": self.s.summary,
            "can_tick": self.s.alive && self.s.pending.is_empty() && self.s.interview.is_none(),
            "can_legacy": can_legacy,
            "careers": CAREERS.iter().map(|c| json!({
                "id": c.id, "base": c.base, "max_level": c.max_level, "growth": c.growth, "req_edu": c.req_edu,
                "req_program": c.req_program, "key_stat": c.key_stat, "difficulty": c.difficulty
            })).collect::<Vec<_>>(),
            "programs": PROGRAMS.iter().map(|p| json!({
                "id": p.id, "level": p.level, "years": p.years, "cost": p.cost, "req_edu": p.req_edu,
                "req_int": p.req_int, "req_health": p.req_health
            })).collect::<Vec<_>>(),
            "prices": {
                "house": [self.pts(HOUSE_PRICES[0]), self.pts(HOUSE_PRICES[1]), self.pts(HOUSE_PRICES[2]), self.pts(HOUSE_PRICES[3])],
                "car": [self.pts(CAR_PRICES[0]), self.pts(CAR_PRICES[1]), self.pts(CAR_PRICES[2])],
                "business_small": self.pts(BUSINESS_SMALL), "business_large": self.pts(BUSINESS_LARGE),
                "loan_limit": self.loan_limit()
            }
        })
    }
}

fn weighted_family(rng: &mut Rng) -> i32 {
    let total: i32 = FAMILY_WEIGHTS.iter().sum();
    let mut roll = rng.range(1, total as i64) as i32;
    for (i, w) in FAMILY_WEIGHTS.iter().enumerate() {
        roll -= *w;
        if roll <= 0 {
            return i as i32;
        }
    }
    2
}
