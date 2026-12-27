import type { View } from './engine';
import type { Meta, SaveSlot, Settings } from './save';

export type Route = 'home' | 'create' | 'game' | 'summary' | 'challenges' | 'settings' | 'ribbons';

export interface Draft {
  name: string;
  sex: 'm' | 'f' | '';
  country: string;
  family: number | null;
  seed: string;
  challenge: string | null;
  daily: string | null;
}

export type DeltaKey = 'happiness' | 'health' | 'intelligence' | 'appearance' | 'reputation' | 'fame' | 'money' | 'net_worth';

export interface AppState {
  route: Route;
  view: View | null;
  saves: SaveSlot[];
  meta: Meta;
  settings: Settings;
  draft: Draft;
  /** Panel abierto en la hoja inferior de móvil: activities | people | money | more */
  sheet: string | null;
  confirmDelete: string | null;
  deltas: Partial<Record<DeltaKey, number>>;
  newRibbons: string[];
  today: string;
  openSaves: boolean;
  busy: boolean;
}
