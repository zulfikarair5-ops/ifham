// Progress + settings in one localStorage key
import { signal, computed } from '@preact/signals';
import type { CatId } from './data';

const KEY = 'ifham:v1';
export interface Report { id: string; lemma: string; note: string; at: number }
export interface State {
  known: Record<string, number>; // lemma id -> time marked
  cursor: number; // order (1-based) of the next card in the main sequence
  cats: CatId[];
  arabicScale: number; // 0.8 – 1.6
  theme: 'dark' | 'light';
  onboarded: boolean;
  reports: Report[];
  lastExportKnown: number;
}
const ALL: CatId[] = ['verb', 'noun', 'adj', 'propn', 'pron', 'part'];
const initial: State = { known: {}, cursor: 1, cats: ALL, arabicScale: 1, theme: 'dark', onboarded: false, reports: [], lastExportKnown: 0 };

function load(): State {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) return { ...initial, ...s }; } catch {}
  return { ...initial };
}
export const state = signal<State>(load());
export const save = (patch: Partial<State>) => {
  state.value = { ...state.value, ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(state.value)); } catch {}
};
export const knownCount = computed(() => Object.keys(state.value.known).length);
export const isKnown = (id: string) => !!state.value.known[id];
export function setKnown(id: string, on: boolean) {
  const known = { ...state.value.known };
  if (on) known[id] = Date.now(); else delete known[id];
  save({ known });
}
export function exportJSON() {
  const s = state.value;
  return JSON.stringify({ app: 'ifham', version: 1, exportedAt: new Date().toISOString(), ...s }, null, 1);
}
export function importJSON(text: string) {
  const d = JSON.parse(text);
  if (d.app !== 'ifham' || typeof d.known !== 'object') throw new Error('Fail ini bukan sandaran Ifham.');
  save({ known: d.known, cursor: d.cursor || 1, cats: d.cats || ALL, reports: d.reports || [], arabicScale: d.arabicScale || 1, theme: d.theme || 'dark', onboarded: true });
}
export const resetAll = () => { localStorage.removeItem(KEY); state.value = { ...initial, onboarded: true }; save({}); };

if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
