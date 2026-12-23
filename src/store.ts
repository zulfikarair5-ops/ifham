// Progress + settings in one localStorage key
import { signal, computed } from '@preact/signals';
import type { CatId } from './data';

const KEY = 'ifham:v1';
export interface Report { id: string; lemma: string; note: string; at: number }
export interface State {
  known: Record<string, number>; // lemma id -> time marked
  cursor: number; // `order` of the current card in the main sequence, 0 = start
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
  skip: Record<string, { due: number; n: number }>; // Langkau: session number when the word comes back, times skipped
  sess: number; // learning sessions started
  ord: string; // card order `cursor` refers to
  offline: { data?: string; mushaf?: string }; // version of each pack stored for offline use
}
const ALL: CatId[] = ['verb', 'noun', 'adj', 'propn', 'pron', 'part'];
const initial: State = { known: {}, cursor: 0, cats: ALL, arabicScale: 1, theme: 'dark', onboarded: false, reports: [], lastExportKnown: 0, edits: {}, focus: null, showTr: false, lastRead: 0, lastPage: 0, skip: {}, sess: 0, ord: '', offline: {} };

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
  const skip = { ...state.value.skip }; delete skip[id];
  save({ known, skip });
}
/** Langkau: bring the word back after 1, then 2, 4 and at most 8 sessions */
export function setSkipped(id: string) {
  if (state.value.known[id]) return;
  const n = (state.value.skip[id]?.n || 0) + 1;
  save({ skip: { ...state.value.skip, [id]: { due: state.value.sess + 2 ** Math.min(n - 1, 3), n } } });
}
let order: { ord: string; alias: Record<string, string> } | null = null;
/** Bring saved progress in line with the current data: merged word ids and a changed card order. */
export function migrate(o = order) {
  if (!o) return;
  order = o;
  const s = state.value;
  if (s.ord === o.ord) return;
  const move = <T,>(r: Record<string, T>) => { const out = { ...r }; for (const [a, b] of Object.entries(o.alias)) if (a in out) { if (!(b in out)) out[b] = out[a]; delete out[a]; } return out; };
  const known = move(s.known), skip = move(s.skip);
  for (const id in skip) if (known[id]) delete skip[id];
  save({ known, skip, edits: move(s.edits), cursor: 0, focus: s.focus && { kind: s.focus.kind, n: s.focus.n }, ord: o.ord });
}
export function exportJSON() {
  const s = state.value;
  const { offline: _, ...rest } = s; // stored files stay on this device
  return JSON.stringify({ app: 'ifham', version: 1, exportedAt: new Date().toISOString(), ...rest }, null, 1);
}
export function importJSON(text: string) {
  const d = JSON.parse(text);
  if (d.app !== 'ifham' || typeof d.known !== 'object') throw new Error('Fail ini bukan sandaran Ifham.');
  save({ known: d.known, cursor: d.cursor || 0, cats: d.cats || ALL, reports: d.reports || [], arabicScale: d.arabicScale || 1, theme: d.theme || 'dark', edits: d.edits || {}, focus: null, onboarded: true, skip: d.skip || {}, sess: d.sess || 0, ord: d.ord || '' });
  migrate();
}
export const resetAll = () => { localStorage.removeItem(KEY); state.value = { ...initial, onboarded: true, offline: state.value.offline }; save({}); migrate(); };

if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
