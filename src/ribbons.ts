// Logros de vida (ribbons). Se evalúan sobre la vista del motor siempre que cambia algo.
import type { View } from './engine';
import { unitFor } from './i18n';

export interface RibbonCtx {
  view: View;
  unit: number;
  final: boolean;
  career: string | null;
  level: number;
  children: View['people'];
  hasMsg: (msg: string) => boolean;
}

export interface RibbonDef {
  id: string;
  icon: string;
  name: { es: string; en: string };
  desc: { es: string; en: string };
  test: (c: RibbonCtx) => boolean;
}

export function ribbonCtx(view: View, final = false): RibbonCtx {
  const msgs = new Set(view.diary.map((d) => d.msg).filter((m): m is string => Boolean(m)));
  return {
    view,
    unit: unitFor(view.country),
    final,
    career: view.job?.career ?? view.summary?.career ?? null,
    level: view.job?.level ?? view.summary?.career_level ?? 0,
    children: view.people.filter((p) => p.kind === 'child'),
    hasMsg: (m) => msgs.has(m),
  };
}

const ARTISTS = ['musician', 'actor', 'writer', 'designer', 'influencer'];

function R(id: string, icon: string, es: string, en: string, dEs: string, dEn: string, test: (c: RibbonCtx) => boolean): RibbonDef {
  return { id, icon, name: { es, en }, desc: { es: dEs, en: dEn }, test };
}

export const RIBBONS: RibbonDef[] = [
  R('millionaire', 'coins', 'Millonario', 'Millionaire', 'Patrimonio de un millón o más.', 'A net worth of one million or more.', (c) => c.view.net_worth >= 1000 * c.unit),
  R('club_100', 'coins', 'Club de los cien mil', 'Six-figure club', 'Patrimonio de al menos 100.000.', 'A net worth of at least 100,000.', (c) => c.view.net_worth >= 100 * c.unit),
  R('centenarian', 'sparkle', 'Centenario', 'Centenarian', 'Cumple 100 años.', 'Turn 100.', (c) => c.view.age >= 100),
  R('nonagenarian', 'sparkle', 'Nonagenario', 'Nineties club', 'Cumple 90 años.', 'Turn 90.', (c) => c.view.age >= 90),
  R('long_life', 'heart', 'Vida larga', 'Long haul', 'Cumple 85 años.', 'Turn 85.', (c) => c.view.age >= 85),
  R('parent_of_year', 'users', 'Padre del año', 'Parent of the Year', 'Tres hijos o más, todos con relación alta.', 'Three or more children, all with a strong bond.', (c) => c.children.length >= 3 && c.children.every((p) => p.alive && p.relation >= 70)),
  R('big_family', 'users', 'Familia numerosa', 'Big family', 'Cuatro hijos o más.', 'Four or more children.', (c) => c.children.length >= 4),
  R('first_child', 'users', 'Primer hijo', 'First child', 'Tiene un hijo o hija.', 'Have a child.', (c) => c.children.length >= 1),
  R('artist', 'palette', 'Vida de artista', 'Life of an artist', 'Vive del arte, la música o las letras en nivel Senior.', 'Make a living from art, music or words at Senior level.', (c) => Boolean(c.career && ARTISTS.includes(c.career) && c.level >= 3)),
  R('superstar', 'flame', 'Superestrella', 'Superstar', 'Llega a 90 de fama.', 'Reach 90 fame.', (c) => c.view.stats.fame >= 90),
  R('famous_25', 'flame', 'Famoso antes de los 25', 'Famous before 25', 'Llega a 70 de fama antes de cumplir 26.', 'Reach 70 fame before turning 26.', (c) => c.view.stats.fame >= 70 && c.view.age <= 25),
  R('influencer', 'flame', 'Creador de contenido', 'Content creator', 'Influencer en nivel Coordinador.', 'Influencer at Coordinator level.', (c) => c.career === 'influencer' && c.level >= 4),
  R('pro_athlete', 'medal', 'Atleta de élite', 'Elite athlete', 'Deportista profesional en nivel Senior.', 'Professional athlete at Senior level.', (c) => c.career === 'athlete' && c.level >= 3),
  R('doctor', 'heart', 'Bata blanca', 'White coat', 'Ejerce como médico o médica.', 'Work as a doctor.', (c) => c.career === 'doctor' && c.level >= 1),
  R('top_doctor', 'heart', 'Jefe de medicina', 'Head of medicine', 'Llega al nivel 6 como médico o médica.', 'Reach level 6 as a doctor.', (c) => c.career === 'doctor' && c.level >= 6),
  R('lawyer_up', 'briefcase', 'Toga y maletín', 'Robe and briefcase', 'Abogado o abogada en nivel Coordinador.', 'Lawyer at Coordinator level.', (c) => c.career === 'lawyer' && c.level >= 4),
  R('engineer', 'briefcase', 'Ingeniero', 'Engineer', 'Ingeniero o ingeniera en nivel Experimentado.', 'Engineer at Experienced level.', (c) => c.career === 'engineer' && c.level >= 2),
  R('scientist', 'book', 'Bata de laboratorio', 'Lab coat', 'Científico o científica en nivel Senior.', 'Scientist at Senior level.', (c) => c.career === 'scientist' && c.level >= 3),
  R('phd', 'graduation', 'Doctorado', 'Doctorate', 'Completa un doctorado.', 'Complete a doctorate.', (c) => c.view.education.level >= 6),
  R('masters', 'graduation', 'Máster', 'Master’s degree', 'Completa un máster o estudios equivalentes.', 'Complete a master’s or equivalent.', (c) => c.view.education.level >= 5),
  R('graduate', 'graduation', 'Titulado', 'Graduate', 'Completa estudios superiores.', 'Complete higher education.', (c) => c.view.education.level >= 4),
  R('selfmade', 'coins', 'Hecho a sí mismo', 'Self-made', 'Empieza pobre y llega a 500.000 de patrimonio.', 'Start poor and reach a 500,000 net worth.', (c) => c.view.family_level === 0 && c.view.net_worth >= 500 * c.unit),
  R('poor_rich', 'coins', 'Del barrio a lo más alto', 'From the block to the top', 'Empieza pobre y llega a 200.000.', 'Start poor and reach 200,000.', (c) => c.view.family_level === 0 && c.view.net_worth >= 200 * c.unit),
  R('rich_kid', 'coins', 'Niño rico', 'Rich kid', 'Nace en familia rica y multiplica lo que había.', 'Born rich and grow it further.', (c) => c.view.family_level >= 4 && c.view.net_worth >= 300 * c.unit),
  R('president', 'crown', 'Presidente', 'President', 'Llega a lo más alto de la política.', 'Reach the top of politics.', (c) => c.career === 'politician' && c.level >= 6),
  R('politician', 'crown', 'Escaño ganado', 'Seat won', 'Político o política en nivel Senior.', 'Politician at Senior level.', (c) => c.career === 'politician' && c.level >= 3),
  R('general', 'medal', 'General', 'General', 'Llega al nivel 7 en el ejército.', 'Reach level 7 in the military.', (c) => c.career === 'soldier' && c.level >= 7),
  R('soldier', 'medal', 'Carrera militar', 'Military career', 'Militar en nivel Senior.', 'Soldier at Senior level.', (c) => c.career === 'soldier' && c.level >= 3),
  R('police_chief', 'shield', 'Comisario', 'Police chief', 'Llega al nivel 5 en la policía.', 'Reach level 5 in the police.', (c) => c.career === 'police' && c.level >= 5),
  R('firefighter', 'flame', 'Apagar fuegos', 'Fire starter', 'Bombero o bombera en nivel Experimentado.', 'Firefighter at Experienced level.', (c) => c.career === 'firefighter' && c.level >= 2),
  R('chef_star', 'coffee', 'Cocina de autor', 'Signature kitchen', 'Cocinero o cocinera en nivel Coordinador.', 'Chef at Coordinator level.', (c) => c.career === 'chef' && c.level >= 4),
  R('pilot', 'plane', 'Capitán de vuelo', 'Flight captain', 'Piloto en nivel Senior.', 'Pilot at Senior level.', (c) => c.career === 'pilot' && c.level >= 3),
  R('teacher', 'book', 'Maestro', 'Teacher', 'Docente en nivel Senior.', 'Teacher at Senior level.', (c) => c.career === 'teacher' && c.level >= 3),
  R('nurse', 'heart', 'Enfermería', 'Nurse', 'Enfermero o enfermera en nivel Senior.', 'Nurse at Senior level.', (c) => c.career === 'nurse' && c.level >= 3),
  R('tech_lead', 'briefcase', 'Arquitecto de software', 'Software architect', 'Programador o programadora en nivel Jefe de equipo.', 'Software developer at Team lead level.', (c) => c.career === 'software_dev' && c.level >= 5),
  R('entrepreneur', 'briefcase', 'Empresario', 'Entrepreneur', 'Emprendedor o emprendedora en nivel Coordinador.', 'Entrepreneur at Coordinator level.', (c) => c.career === 'entrepreneur' && c.level >= 4),
  R('business_owner', 'briefcase', 'Dueño de un negocio', 'Business owner', 'Monta un negocio propio.', 'Start your own business.', (c) => c.view.assets.business > 0),
  R('business_fortune', 'coins', 'Imperio', 'Empire', 'Negocio valorado en 150.000 o más.', 'A business worth 150,000 or more.', (c) => c.view.assets.business >= 150 * c.unit),
  R('homeowner', 'home', 'Techo propio', 'Homeowner', 'Compra una vivienda.', 'Buy a home.', (c) => c.view.assets.house >= 1),
  R('mansion', 'home', 'Mansión', 'Mansion', 'Llega a la vivienda de nivel 4.', 'Reach housing level 4.', (c) => c.view.assets.house >= 4),
  R('car_lover', 'car', 'Buen garaje', 'Nice garage', 'Llega al coche de nivel 3.', 'Reach car level 3.', (c) => c.view.assets.car >= 3),
  R('investor', 'coins', 'Inversor', 'Investor', 'Tiene 50.000 o más en bolsa.', 'Hold 50,000 or more in stocks.', (c) => c.view.assets.stocks >= 50 * c.unit),
  R('crypto_whale', 'coins', 'Ballena cripto', 'Crypto whale', 'Tiene 100.000 o más en cripto.', 'Hold 100,000 or more in crypto.', (c) => c.view.assets.crypto >= 100 * c.unit),
  R('jailbird', 'lock', 'Visitante de la cárcel', 'Guest of the state', 'Pasa por prisión.', 'Spend time in prison.', (c) => c.view.flags.includes('been_jailed')),
  R('socialite', 'users', 'Vida social', 'Socialite', 'Llega a 85 de reputación.', 'Reach 85 reputation.', (c) => c.view.stats.reputation >= 85),
  R('beloved', 'smile', 'Muy querido', 'Well loved', 'Llega a 90 de felicidad.', 'Reach 90 happiness.', (c) => c.view.stats.happiness >= 90),
  R('healthy_90', 'heart', 'Nonagenario en forma', 'Fit at ninety', 'Llega a 90 años con salud de 60 o más.', 'Reach 90 with health at 60 or more.', (c) => c.view.age >= 90 && c.view.stats.health >= 60),
  R('married', 'heart', 'Boda', 'Wedding bells', 'Se casa.', 'Get married.', (c) => c.hasMsg('married') || Boolean(c.view.summary?.married)),
  R('divorced', 'heart', 'Separación', 'Split', 'Se divorcia o se separa.', 'Get divorced or split up.', (c) => c.hasMsg('divorced')),
  R('orphan', 'heart', 'Huérfano temprano', 'Early orphan', 'Pierde a un progenitor antes de los 18.', 'Lose a parent before turning 18.', (c) => c.view.diary.some((d) => d.msg === 'person_died' && d.params.kind === 'parent' && d.age < 18)),
  R('widow', 'heart', 'Viudo o viuda', 'Widowed', 'Pierde a su pareja o cónyuge.', 'Lose a partner or spouse.', (c) => c.view.diary.some((d) => d.msg === 'person_died' && (d.params.kind === 'spouse' || d.params.kind === 'partner'))),
  R('rehab', 'leaf', 'Segunda oportunidad', 'Second chance', 'Deja una adicción con ayuda.', 'Leave an addiction with help.', (c) => c.hasMsg('rehab')),
  R('hard_worker', 'briefcase', 'Vida laboral', 'Working life', 'Suma 45 años trabajados.', 'Work for 45 years.', (c) => c.view.years_worked >= 45),
  R('rich_pension', 'coins', 'Jubilación dorada', 'Golden retirement', 'Jubilado con pensión de 25.000 o más al año.', 'Retired with a pension of 25,000 or more a year.', (c) => c.view.retired && c.view.pension >= 25 * c.unit),
  R('prodigy', 'brain', 'Cerebrito', 'Whiz kid', 'Llega a 95 de inteligencia.', 'Reach 95 smarts.', (c) => c.view.stats.intelligence >= 95),
  R('beauty', 'sparkle', 'Belleza cinematográfica', 'Screen beauty', 'Llega a 95 de apariencia.', 'Reach 95 looks.', (c) => c.view.stats.appearance >= 95),
  R('icon', 'sparkle', 'Icono', 'Icon', 'Apariencia de 90 y fama de 60.', 'Looks of 90 and fame of 60.', (c) => c.view.stats.appearance >= 90 && c.view.stats.fame >= 60),
  R('genius', 'brain', 'Genio', 'Genius', 'Inteligencia de 90 y estudios de máster.', 'Smarts of 90 and a master’s degree.', (c) => c.view.stats.intelligence >= 90 && c.view.education.level >= 5),
  R('athlete_health', 'heart', 'En forma a los 60', 'Fit at sixty', 'Salud de 95 a partir de los 60.', 'Health of 95 at age 60 or more.', (c) => c.view.age >= 60 && c.view.stats.health >= 95),
  R('good_child', 'users', 'Buen hijo', 'Good child', 'Mantiene a sus progenitores con relación de 90 o más.', 'Keeps parents at 90 or more relationship.', (c) => c.view.people.some((p) => p.alive && p.kind === 'parent' && p.relation >= 90)),
  R('friend_in_need', 'users', 'Amistad de verdad', 'True friend', 'Alguien de confianza con relación de 90 o más.', 'A friend with a relationship of 90 or more.', (c) => c.view.people.some((p) => p.alive && p.kind === 'friend' && p.relation >= 90)),
  R('soulmate', 'heart', 'Media naranja', 'Soulmate', 'Cónyuge con relación de 95 o más.', 'A spouse with a relationship of 95 or more.', (c) => c.view.people.some((p) => p.alive && p.kind === 'spouse' && p.relation >= 95)),
  R('black_sheep', 'leaf', 'Oveja negra', 'Black sheep', 'Algún progenitor con relación de 15 o menos.', 'A parent at 15 or less relationship.', (c) => c.view.people.some((p) => p.kind === 'parent' && p.relation <= 15)),
  R('short_intense', 'flame', 'Corto pero intenso', 'Short but sweet', 'Muere antes de los 30 con felicidad de 80 o más.', 'Die before 30 with happiness at 80 or more.', (c) => c.final && c.view.age < 30 && c.view.stats.happiness >= 80),
  R('legacy', 'users', 'Legado', 'Legacy', 'Alcanza la segunda generación.', 'Reach the second generation.', (c) => c.view.generation >= 2),
  R('dynasty', 'users', 'Dinastía', 'Dynasty', 'Alcanza la tercera generación.', 'Reach the third generation.', (c) => c.view.generation >= 3),
  R('ch_poor_to_president', 'crown', 'De barrio a presidente', 'From the block to the presidency', 'Supera el reto empezando pobre y llegando a presidente.', 'Beat the challenge: start poor and become president.', (c) => c.view.challenge === 'poor_to_president' && c.career === 'politician' && c.level >= 6 && c.view.family_level === 0),
  R('ch_centenarian', 'sparkle', 'Reto: centenario', 'Challenge: centenarian', 'Supera el reto y cumple 100 años.', 'Beat the challenge and turn 100.', (c) => c.view.challenge === 'centenarian' && c.view.age >= 100),
  R('ch_famous_25', 'flame', 'Reto: famoso a los 25', 'Challenge: famous at 25', 'Supera el reto de fama antes de los 26.', 'Beat the fame before 26 challenge.', (c) => c.view.challenge === 'famous_25' && c.view.stats.fame >= 70 && c.view.age <= 25),
  R('ch_selfmade', 'coins', 'Reto: hecho a sí mismo', 'Challenge: self-made', 'Supera el reto empezando pobre y llegando a un millón.', 'Beat the challenge: start poor and reach one million.', (c) => c.view.challenge === 'selfmade' && c.view.family_level === 0 && c.view.net_worth >= 1000 * c.unit),
  R('ch_phd', 'graduation', 'Reto: doctor', 'Challenge: doctor', 'Supera el reto del doctorado.', 'Beat the doctorate challenge.', (c) => c.view.challenge === 'phd' && c.view.education.level >= 6),
  R('ch_survivor', 'heart', 'Reto: superviviente', 'Challenge: survivor', 'Supera el reto y llega vivo a los 80.', 'Beat the challenge and reach 80 alive.', (c) => c.view.challenge === 'survivor' && c.view.age >= 80),
  R('scholar', 'graduation', 'Becario MEC', 'MEC scholar', 'Consigue una beca MEC.', 'Get an MEC grant.', (c) => c.view.flags.includes('beca_concedida')),
  R('scholar_streak', 'graduation', 'Beca renovada', 'Renewed grant', 'Cobra la beca tres cursos seguidos.', 'Receive the grant three years in a row.', (c) => c.view.education.beca.racha >= 3),
  R('scholar_tenth', 'graduation', 'Por una décima', 'One tenth short', 'Se queda sin beca por pocas décimas de nota.', 'Miss the grant by a few tenths of a point.', (c) => c.view.flags.includes('beca_por_decimas')),
  R('scholar_return', 'coins', 'Devuelta', 'Paid back', 'Devuelve una beca perdida.', 'Repay a lost grant.', (c) => c.view.flags.includes('beca_devuelta')),
];

export const RIBBON_MAP: Map<string, RibbonDef> = new Map(RIBBONS.map((r) => [r.id, r]));

/** Devuelve los ids de logros cumplidos ahora mismo. */
export function evaluateRibbons(view: View, final = false): string[] {
  const ctx = ribbonCtx(view, final);
  return RIBBONS.filter((r) => {
    try {
      return r.test(ctx);
    } catch {
      return false;
    }
  }).map((r) => r.id);
}

export function ribbonName(id: string, lang: 'es' | 'en'): string {
  return RIBBON_MAP.get(id)?.name[lang] ?? id;
}
