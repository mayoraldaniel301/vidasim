import type { View } from './engine';
import { unitFor } from './i18n';

export interface ChallengeDef {
  id: string;
  icon: string;
  /** Nivel de familia forzado por el reto (null = no fuerza). */
  family: number | null;
}

export const CHALLENGES: ChallengeDef[] = [
  { id: 'poor_to_president', icon: 'crown', family: 0 },
  { id: 'centenarian', icon: 'sparkle', family: null },
  { id: 'famous_25', icon: 'flame', family: null },
  { id: 'selfmade', icon: 'coins', family: 0 },
  { id: 'phd', icon: 'graduation', family: null },
  { id: 'survivor', icon: 'heart', family: null },
];

export function challengeDef(id: string | null | undefined): ChallengeDef | undefined {
  return CHALLENGES.find((c) => c.id === id);
}

/** ¿Se cumplió el objetivo del reto? Se evalúa con la vista actual o la final. */
export function challengeGoalMet(id: string, v: View): boolean {
  switch (id) {
    case 'poor_to_president':
      return v.family_level === 0 && (
        (v.job?.career === 'politician' && v.job.level >= v.job.max_level) ||
        (v.summary?.career === 'politician' && v.summary.career_level >= 6)
      );
    case 'centenarian':
      return v.age >= 100;
    case 'famous_25':
      return v.stats.fame >= 70 && v.age <= 25;
    case 'selfmade':
      return v.family_level === 0 && v.net_worth >= 1000 * unitFor(v.country);
    case 'phd':
      return v.education.level >= 6;
    case 'survivor':
      return v.age >= 80;
    default:
      return false;
  }
}
