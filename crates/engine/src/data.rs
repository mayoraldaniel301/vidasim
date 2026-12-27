//! Tablas estáticas del juego: países, profesiones, estudios, nombres y caracteres.

pub struct CountryDef {
    pub code: &'static str,
    pub cost: f64,
    pub life_exp: f64,
    pub tax: f64,
    pub retire_age: u8,
    pub names: &'static str,
}

pub const COUNTRIES: &[CountryDef] = &[
    CountryDef { code: "ES", cost: 1.00, life_exp: 83.5, tax: 0.20, retire_age: 67, names: "es" },
    CountryDef { code: "MX", cost: 0.55, life_exp: 75.5, tax: 0.15, retire_age: 65, names: "es" },
    CountryDef { code: "AR", cost: 0.50, life_exp: 77.0, tax: 0.17, retire_age: 65, names: "es" },
    CountryDef { code: "US", cost: 1.45, life_exp: 79.0, tax: 0.20, retire_age: 67, names: "en" },
    CountryDef { code: "DE", cost: 1.15, life_exp: 81.3, tax: 0.28, retire_age: 67, names: "de" },
    CountryDef { code: "FR", cost: 1.10, life_exp: 82.8, tax: 0.28, retire_age: 64, names: "fr" },
    CountryDef { code: "JP", cost: 1.05, life_exp: 84.5, tax: 0.20, retire_age: 65, names: "jp" },
    CountryDef { code: "NG", cost: 0.30, life_exp: 63.0, tax: 0.12, retire_age: 60, names: "ng" },
    CountryDef { code: "IN", cost: 0.35, life_exp: 70.0, tax: 0.15, retire_age: 60, names: "in" },
    CountryDef { code: "BR", cost: 0.55, life_exp: 76.0, tax: 0.18, retire_age: 65, names: "br" },
];

pub fn country(code: &str) -> &'static CountryDef {
    COUNTRIES.iter().find(|c| c.code == code).unwrap_or(&COUNTRIES[0])
}

pub struct CareerDef {
    pub id: &'static str,
    pub base: i64,
    pub max_level: u8,
    pub growth: f64,
    pub req_edu: u8,
    pub req_program: Option<&'static str>,
    /// Estadística que más pesa en el rendimiento y en la entrevista.
    pub key_stat: &'static str,
    /// Dificultad extra para superar la entrevista (0 = fácil, 3 = difícil).
    pub difficulty: f64,
}

pub const CAREERS: &[CareerDef] = &[
    CareerDef { id: "office_clerk", base: 16000, max_level: 5, growth: 1.28, req_edu: 2, req_program: None, key_stat: "intelligence", difficulty: 0.0 },
    CareerDef { id: "waiter", base: 15000, max_level: 4, growth: 1.22, req_edu: 2, req_program: None, key_stat: "appearance", difficulty: 0.0 },
    CareerDef { id: "courier", base: 15000, max_level: 4, growth: 1.22, req_edu: 2, req_program: None, key_stat: "health", difficulty: 0.0 },
    CareerDef { id: "driver", base: 17000, max_level: 4, growth: 1.25, req_edu: 2, req_program: None, key_stat: "health", difficulty: 0.1 },
    CareerDef { id: "farmer", base: 15000, max_level: 5, growth: 1.25, req_edu: 0, req_program: None, key_stat: "health", difficulty: 0.0 },
    CareerDef { id: "hairdresser", base: 16000, max_level: 4, growth: 1.28, req_edu: 3, req_program: Some("beauty"), key_stat: "appearance", difficulty: 0.0 },
    CareerDef { id: "chef", base: 18000, max_level: 5, growth: 1.35, req_edu: 3, req_program: Some("cooking"), key_stat: "intelligence", difficulty: 0.2 },
    CareerDef { id: "police", base: 20000, max_level: 6, growth: 1.32, req_edu: 3, req_program: Some("police_academy"), key_stat: "health", difficulty: 0.3 },
    CareerDef { id: "firefighter", base: 20000, max_level: 5, growth: 1.30, req_edu: 3, req_program: Some("fire_academy"), key_stat: "health", difficulty: 0.3 },
    CareerDef { id: "nurse", base: 24000, max_level: 6, growth: 1.32, req_edu: 4, req_program: Some("nursing"), key_stat: "intelligence", difficulty: 0.4 },
    CareerDef { id: "teacher", base: 22000, max_level: 6, growth: 1.30, req_edu: 4, req_program: Some("teaching"), key_stat: "intelligence", difficulty: 0.3 },
    CareerDef { id: "accountant", base: 24000, max_level: 6, growth: 1.35, req_edu: 4, req_program: Some("business"), key_stat: "intelligence", difficulty: 0.4 },
    CareerDef { id: "journalist", base: 21000, max_level: 6, growth: 1.35, req_edu: 4, req_program: Some("journalism"), key_stat: "intelligence", difficulty: 0.4 },
    CareerDef { id: "designer", base: 23000, max_level: 5, growth: 1.38, req_edu: 4, req_program: Some("design"), key_stat: "appearance", difficulty: 0.3 },
    CareerDef { id: "software_dev", base: 32000, max_level: 7, growth: 1.42, req_edu: 4, req_program: Some("computer_science"), key_stat: "intelligence", difficulty: 1.0 },
    CareerDef { id: "lawyer", base: 34000, max_level: 7, growth: 1.45, req_edu: 4, req_program: Some("law"), key_stat: "intelligence", difficulty: 1.4 },
    CareerDef { id: "architect", base: 30000, max_level: 6, growth: 1.40, req_edu: 5, req_program: Some("architecture"), key_stat: "intelligence", difficulty: 1.2 },
    CareerDef { id: "engineer", base: 32000, max_level: 7, growth: 1.40, req_edu: 5, req_program: Some("engineering"), key_stat: "intelligence", difficulty: 1.2 },
    CareerDef { id: "scientist", base: 28000, max_level: 7, growth: 1.38, req_edu: 5, req_program: Some("science"), key_stat: "intelligence", difficulty: 1.3 },
    CareerDef { id: "doctor", base: 42000, max_level: 8, growth: 1.50, req_edu: 5, req_program: Some("medicine"), key_stat: "intelligence", difficulty: 2.0 },
    CareerDef { id: "vet", base: 30000, max_level: 6, growth: 1.38, req_edu: 5, req_program: Some("veterinary"), key_stat: "intelligence", difficulty: 1.1 },
    CareerDef { id: "pilot", base: 40000, max_level: 6, growth: 1.45, req_edu: 4, req_program: Some("aviation"), key_stat: "health", difficulty: 1.8 },
    CareerDef { id: "soldier", base: 19000, max_level: 8, growth: 1.30, req_edu: 2, req_program: None, key_stat: "health", difficulty: 0.3 },
    CareerDef { id: "politician", base: 26000, max_level: 6, growth: 1.50, req_edu: 4, req_program: Some("politics"), key_stat: "reputation", difficulty: 1.6 },
    CareerDef { id: "entrepreneur", base: 18000, max_level: 8, growth: 1.60, req_edu: 2, req_program: None, key_stat: "reputation", difficulty: 0.8 },
    CareerDef { id: "athlete", base: 22000, max_level: 7, growth: 1.75, req_edu: 2, req_program: None, key_stat: "health", difficulty: 1.4 },
    CareerDef { id: "musician", base: 15000, max_level: 6, growth: 1.65, req_edu: 2, req_program: None, key_stat: "appearance", difficulty: 1.0 },
    CareerDef { id: "actor", base: 16000, max_level: 6, growth: 1.70, req_edu: 2, req_program: None, key_stat: "appearance", difficulty: 1.2 },
    CareerDef { id: "influencer", base: 12000, max_level: 7, growth: 1.80, req_edu: 2, req_program: None, key_stat: "appearance", difficulty: 0.6 },
    CareerDef { id: "writer", base: 14000, max_level: 6, growth: 1.50, req_edu: 2, req_program: None, key_stat: "intelligence", difficulty: 0.7 },
];

pub fn career(id: &str) -> Option<&'static CareerDef> {
    CAREERS.iter().find(|c| c.id == id)
}

pub struct ProgramDef {
    pub id: &'static str,
    pub level: u8,
    pub years: u8,
    pub cost: i64,
    pub req_edu: u8,
    pub req_int: i32,
    pub req_health: i32,
}

/// Programas de estudios. `level` es el nivel educativo que se obtiene al terminar.
/// Niveles: 0 ninguno, 1 primaria, 2 secundaria, 3 formación profesional,
/// 4 grado, 5 máster o equivalente largo, 6 doctorado.
pub const PROGRAMS: &[ProgramDef] = &[
    ProgramDef { id: "beauty", level: 3, years: 1, cost: 700, req_edu: 2, req_int: 0, req_health: 0 },
    ProgramDef { id: "fire_academy", level: 3, years: 1, cost: 700, req_edu: 2, req_int: 0, req_health: 55 },
    ProgramDef { id: "cooking", level: 3, years: 2, cost: 900, req_edu: 2, req_int: 0, req_health: 0 },
    ProgramDef { id: "police_academy", level: 3, years: 2, cost: 800, req_edu: 2, req_int: 0, req_health: 55 },
    ProgramDef { id: "teaching", level: 4, years: 4, cost: 1200, req_edu: 2, req_int: 50, req_health: 0 },
    ProgramDef { id: "nursing", level: 4, years: 4, cost: 1600, req_edu: 2, req_int: 55, req_health: 0 },
    ProgramDef { id: "business", level: 4, years: 4, cost: 1600, req_edu: 2, req_int: 50, req_health: 0 },
    ProgramDef { id: "journalism", level: 4, years: 4, cost: 1500, req_edu: 2, req_int: 55, req_health: 0 },
    ProgramDef { id: "arts", level: 4, years: 4, cost: 1400, req_edu: 2, req_int: 40, req_health: 0 },
    ProgramDef { id: "design", level: 4, years: 4, cost: 1500, req_edu: 2, req_int: 45, req_health: 0 },
    ProgramDef { id: "politics", level: 4, years: 4, cost: 1700, req_edu: 2, req_int: 60, req_health: 0 },
    ProgramDef { id: "computer_science", level: 4, years: 4, cost: 1800, req_edu: 2, req_int: 65, req_health: 0 },
    ProgramDef { id: "law", level: 4, years: 4, cost: 2000, req_edu: 2, req_int: 70, req_health: 0 },
    ProgramDef { id: "aviation", level: 4, years: 3, cost: 4000, req_edu: 2, req_int: 60, req_health: 70 },
    ProgramDef { id: "engineering", level: 5, years: 5, cost: 2200, req_edu: 2, req_int: 70, req_health: 0 },
    ProgramDef { id: "architecture", level: 5, years: 6, cost: 2200, req_edu: 2, req_int: 65, req_health: 0 },
    ProgramDef { id: "science", level: 5, years: 5, cost: 2000, req_edu: 2, req_int: 70, req_health: 0 },
    ProgramDef { id: "veterinary", level: 5, years: 5, cost: 2000, req_edu: 2, req_int: 70, req_health: 0 },
    ProgramDef { id: "medicine", level: 5, years: 6, cost: 3000, req_edu: 2, req_int: 80, req_health: 0 },
    ProgramDef { id: "doctorate", level: 6, years: 4, cost: 1500, req_edu: 5, req_int: 75, req_health: 0 },
];

pub fn program(id: &str) -> Option<&'static ProgramDef> {
    PROGRAMS.iter().find(|p| p.id == id)
}

/// Nombres por grupo lingüístico: (masculinos, femeninos, apellidos).
pub fn name_pool(group: &str) -> (&'static [&'static str], &'static [&'static str], &'static [&'static str]) {
    match group {
        "es" => (
            &["Mateo", "Hugo", "Álvaro", "Diego", "Javier", "Sergio", "Bruno", "Iván", "Nicolás", "Tomás", "Andrés", "Raúl", "Gonzalo", "Pablo"],
            &["Lucía", "Marta", "Carmen", "Elena", "Sofía", "Paula", "Inés", "Rocío", "Valeria", "Nuria", "Clara", "Alba", "Irene", "Beatriz"],
            &["García", "Pérez", "Ruiz", "Morales", "Navarro", "Castro", "Ortega", "Vargas", "Delgado", "Romero", "Herrera", "Molina", "Suárez", "Cabrera", "Reyes", "Iglesias"],
        ),
        "en" => (
            &["James", "Ethan", "Noah", "Liam", "Owen", "Caleb", "Mason", "Oliver", "Theo", "Miles"],
            &["Olivia", "Emma", "Ava", "Sophia", "Grace", "Lily", "Nora", "Ruby", "Hazel", "Maya"],
            &["Smith", "Johnson", "Miller", "Davis", "Clark", "Lewis", "Walker", "Young", "Hall", "Brooks", "Reed", "Foster"],
        ),
        "de" => (
            &["Lukas", "Jonas", "Felix", "Leon", "Elias", "Niklas", "Moritz", "Jannik"],
            &["Emma", "Mia", "Hannah", "Lena", "Laura", "Marie", "Greta", "Nele"],
            &["Müller", "Schmidt", "Schneider", "Fischer", "Weber", "Wagner", "Becker", "Hoffmann", "Krüger", "Braun"],
        ),
        "fr" => (
            &["Louis", "Gabriel", "Jules", "Adam", "Raphaël", "Hugo", "Paul", "Nathan"],
            &["Camille", "Léa", "Chloé", "Manon", "Inès", "Jade", "Louise", "Zoé"],
            &["Martin", "Bernard", "Dubois", "Thomas", "Robert", "Petit", "Durand", "Leroy", "Moreau", "Simon"],
        ),
        "jp" => (
            &["Haruto", "Ren", "Yuto", "Sota", "Riku", "Kaito", "Daiki", "Sho"],
            &["Yui", "Aoi", "Hina", "Sakura", "Mio", "Rin", "Mei", "Kaede"],
            &["Sato", "Suzuki", "Takahashi", "Tanaka", "Watanabe", "Ito", "Yamamoto", "Nakamura", "Kobayashi", "Kato"],
        ),
        "ng" => (
            &["Chinedu", "Tunde", "Emeka", "Femi", "Ibrahim", "Chidi", "Segun", "Kelechi"],
            &["Ngozi", "Amara", "Yetunde", "Chioma", "Zainab", "Adaeze", "Folake", "Nkechi"],
            &["Okafor", "Adeyemi", "Balogun", "Eze", "Okonkwo", "Abubakar", "Adebayo", "Obi", "Danjuma", "Ogunleye"],
        ),
        "in" => (
            &["Arjun", "Rohan", "Vikram", "Aditya", "Kabir", "Ravi", "Ishaan", "Dev"],
            &["Ananya", "Priya", "Meera", "Kavya", "Isha", "Divya", "Tara", "Nisha"],
            &["Sharma", "Patel", "Reddy", "Iyer", "Singh", "Nair", "Gupta", "Rao", "Kulkarni", "Das"],
        ),
        "br" => (
            &["Lucas", "Gabriel", "Rafael", "Thiago", "Pedro", "João", "Bruno", "Caio"],
            &["Ana", "Beatriz", "Larissa", "Camila", "Júlia", "Mariana", "Lívia", "Renata"],
            &["Silva", "Santos", "Oliveira", "Souza", "Pereira", "Costa", "Almeida", "Ferreira", "Rodrigues", "Gomes"],
        ),
        _ => (
            &["Alex", "Sam", "Jordan", "Casey"],
            &["Alex", "Sam", "Jordan", "Casey"],
            &["Doe", "Roe", "Poe"],
        ),
    }
}

pub const TRAITS: &[&str] = &[
    "kind", "stubborn", "funny", "ambitious", "calm", "wild", "caring", "proud", "shy", "adventurous", "honest", "jealous",
];

/// Preguntas de entrevista: para cada pregunta, puntuación (0-2) de cada respuesta.
pub const QUESTION_SCORES: [[u8; 3]; 5] = [
    [2, 0, 1], // "¿Por qué quieres este puesto?"
    [0, 2, 1], // "Un cliente enfadado..."
    [1, 2, 0], // "Tu mayor defecto"
    [2, 1, 0], // "Trabajo en equipo"
    [0, 1, 2], // "¿Dónde te ves en cinco años?"
];
