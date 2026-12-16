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
  theme: 'dark' | 'light' | 'system';
  onboarded: boolean;
  reports: Report[];
  lastExportKnown: number;
  edits: Record<string, { m: string; ok: boolean }>; // own meaning corrections
  focus: null | { kind: 'juz' | 'surah'; n: number; cur?: number }; // learn only words in this portion
  showTr: boolean; // reading mode: show Basmeih translation
  lastRead: number; // last surah opened in reading mode
  lastPage: number; // last mushaf page read
}
const ALL: CatId[] = ['verb', 'noun', 'adj', 'propn', 'pron', 'part'];
const initial: State = { known: {}, cursor: 1, cats: ALL, arabicScale: 1, theme: 'dark', onboarded: false, reports: [], lastExportKnown: 0, edits: {}, focus: null, showTr: false, lastRead: 0, lastPage: 0 };

function load(): State {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) return { ...initial, ...s }; } catch {}
  return { ...initial };
}
export const state = signal<State>(load());
export const save = (patch: Partial<State>) => {
  state.value = { ...state.value, ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(state.value)); } catch {}
};
export function setEdit(id: string, e: { m: string; ok: boolean } | null) {
  const edits = { ...state.value.edits };
  if (e) edits[id] = e; else delete edits[id];
  save({ edits });
}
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
export function importJSON(text: string): number {
  let d: any;
  try {
    // buang BOM / teks lain di sekeliling objek JSON (cth. bila fail disimpan semula sebagai .txt)
    const t = text.replace(/^\uFEFF/, '');
    const a = t.indexOf('{'), b = t.lastIndexOf('}');
    d = JSON.parse(a >= 0 && b > a ? t.slice(a, b + 1) : t);
  } catch { throw new Error('Fail ini bukan sandaran Ifham (JSON rosak).'); }
  if (d && d.app !== 'ifham' && d.state) d = d.state;
  if (!d || typeof d.known !== 'object' || d.known === null) throw new Error('Fail ini bukan sandaran Ifham.');
  save({
    known: d.known, cursor: d.cursor || 1, cats: Array.isArray(d.cats) && d.cats.length ? d.cats : ALL,
    reports: d.reports || [], arabicScale: d.arabicScale || 1, theme: d.theme || state.value.theme, edits: d.edits || {},
    focus: null, onboarded: true, showTr: !!d.showTr, lastRead: d.lastRead || 0, lastPage: d.lastPage || 0,
    lastExportKnown: Object.keys(d.known).length,
  });
  return Object.keys(d.known).length;
}
export const resetAll = () => { localStorage.removeItem(KEY); state.value = { ...initial, onboarded: true }; save({}); };

if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
