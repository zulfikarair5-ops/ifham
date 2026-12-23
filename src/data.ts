// Data loading: static JSON produced by scripts/build-data.mjs
const D = import.meta.env.BASE_URL + 'data';
export type CatId = 'verb' | 'noun' | 'adj' | 'propn' | 'pron' | 'part';
export interface Cat { id: CatId; ms: string; ar: string; tags: string[] }
export interface Card {
  id: string; lemma: string; group: string; root: string; cat: CatId; freq: number; meaning: string; draft: boolean; order: number; orig: string; origDraft: boolean;
}
export interface Index { version: string; mushafVersion: string; ord: string; alias: Record<string, string>; total: number; juzTotal: number[]; surahTotal: number[]; cats: Cat[]; cards: Card[] }
export interface Surah { n: number; ar: string; ms: string; ayat: number; type: string }
export interface SarfRow { 0: string; 1: string; 2?: string | null }
export interface LemmaDetail {
  id: string; lemma: string; cat: CatId; pos: string; posMs: string; posAr: string; freq: number; base: string;
  sarf: null | {
    bab?: string; wazan?: string; table?: [string, string, string | null][]; pattern?: Record<string, string | null>;
    passive?: number; weak?: boolean; deriv?: string; derivAr?: string; verb?: string;
  };
  forms: [string, number][]; nForms: number; occ: string;
  umd?: { ar: string; ms: string; pg: string };
  muf?: { ar: string; ms: string; pg: string };
}
export interface GroupDetail { id: string; root: string | null; freq: number; lemmas: LemmaDetail[]; jab?: { ms: string; pg: string }; maq?: { ar: string; ms: string; pg: string } }
export type Ayah = [string[], string, string[]]; // words, Basmeih, per-word card orders ('12.345')

let index: Index | null = null;
let learning: Card[] = [];
let byId = new Map<string, Card>();
let byGroup = new Map<string, Card[]>();
let surahs: Surah[] = [];
let juzStarts: [number, number][] = [];
let pageStarts: [number, number][] = [];
let coverage: Map<string, { juz: [number, number][]; surah: [number, number][] }> | null = null;

export async function loadCore() {
  const [ix, sj] = await Promise.all([
    fetch(D + '/index.json').then((r) => r.json()),
    fetch(D + '/surah.json').then((r) => r.json()),
  ]);
  const cards: Card[] = ix.cards.map((c: any[], i: number) => ({
    id: c[0], lemma: c[1], group: c[2], root: c[3], cat: c[4], freq: c[5], meaning: c[6], draft: !!c[7], order: i + 1, orig: c[6], origDraft: !!c[7],
  }));
  // `ord` tells saved progress that the learning order changed, see migrate()
  index = { ...ix, cards, ord: ix.ord + '-jarang' };
  // Learning order: fewest occurrences first. Ties keep the data order (common roots first, same root together).
  learning = [...cards].sort((a, b) => a.freq - b.freq || a.order - b.order);
  byId = new Map(cards.map((c) => [c.id, c]));
  byGroup = new Map();
  for (const c of cards) { const a = byGroup.get(c.group) || []; a.push(c); byGroup.set(c.group, a); }
  surahs = sj.surahs; juzStarts = sj.juz; pageStarts = sj.pages || [];
  return index!;
}
export const idx = () => index!;
/** cards in the order they are taught; `order` is only their number in the data files */
export const learningCards = () => learning;
export const byOrder = (o: number) => index!.cards[o - 1];
/** apply the user's own meaning corrections on top of the bundled drafts */
export function applyEdits(edits: Record<string, { m: string; ok: boolean }>) {
  if (!index) return;
  for (const c of index.cards) { const e = edits[c.id]; c.meaning = e ? e.m : c.orig; c.draft = e ? !e.ok : c.origDraft; }
}
export const coverageSync = () => coverage;
export const card = (id: string) => byId.get(id);
export const groupCards = (g: string) => byGroup.get(g) || [];
export const groupsInOrder = () => [...byGroup.keys()];
export const surahList = () => surahs;
export const surahName = (n: number) => surahs[n - 1];
export const juzList = () => juzStarts;
export const pageList = () => pageStarts;
const cmp = (a: [number, number], b: [number, number]) => a[0] - b[0] || a[1] - b[1];
/** Madinah mushaf page (1-based) that holds surah:ayah */
export function pageOf(s: number, a: number) { let lo = 0, hi = pageStarts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (cmp(pageStarts[m], [s, a]) <= 0) lo = m; else hi = m - 1; } return lo + 1; }
export function juzOf(s: number, a: number) { let j = 0; for (let i = 0; i < juzStarts.length; i++) if (cmp(juzStarts[i], [s, a]) <= 0) j = i; return j + 1; }

export async function loadCoverage() {
  if (coverage) return coverage;
  const raw: Record<string, string> = await fetch(D + '/coverage.json').then((r) => r.json());
  const m = new Map<string, { juz: [number, number][]; surah: [number, number][] }>();
  const parse = (s: string) => (s ? s.split(',').map((p) => p.split(':').map(Number) as [number, number]) : []);
  for (const [id, v] of Object.entries(raw)) { const [j, s] = v.split(';'); m.set(id, { juz: parse(j), surah: parse(s) }); }
  coverage = m;
  return m;
}

const groupCache = new Map<string, Promise<GroupDetail>>();
export function loadGroup(g: string) {
  let p = groupCache.get(g);
  if (!p) { p = fetch(`${D}/roots/${g}.json?v=${index?.version}`).then((r) => r.json()); groupCache.set(g, p); p.catch(() => groupCache.delete(g)); }
  return p;
}
const ayatCache = new Map<number, Promise<Ayah[]>>();
export function loadSurah(n: number) {
  let p = ayatCache.get(n);
  if (!p) { p = fetch(`${D}/ayat/${n}.json?v=${index?.version}`).then((r) => r.json()); ayatCache.set(n, p); p.catch(() => ayatCache.delete(n)); }
  return p;
}
const tafsirCache = new Map<number, Promise<string[]>>();
/** Tafsir al-Jalalayn (Arabic) for a surah: one string per ayah ('' = no comment) */
export function loadTafsir(n: number) {
  let p = tafsirCache.get(n);
  if (!p) { p = fetch(`${D}/tafsir/${n}.json?v=${index?.version}`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }); tafsirCache.set(n, p); p.catch(() => tafsirCache.delete(n)); }
  return p;
}
const tafsirMsCache = new Map<number, Promise<string[] | null>>();
let tafsirMsIndex: Promise<number[]> | null = null;
/** Malay (unofficial draft) translation of the Jalalayn excerpts for a surah, or null if not drafted yet */
export function loadTafsirMs(n: number) {
  let p = tafsirMsCache.get(n);
  if (!p) {
    tafsirMsIndex ||= fetch(`${D}/tafsir-ms/index.json?v=${index?.version}`).then((r) => r.json()).catch(() => { tafsirMsIndex = null; return []; });
    p = tafsirMsIndex.then((ix: number[]) => (ix.includes(n) ? fetch(`${D}/tafsir-ms/${n}.json?v=${index?.version}`).then((r) => r.json()) : null));
    tafsirMsCache.set(n, p); p.catch(() => tafsirMsCache.delete(n));
  }
  return p;
}

const strip = (s: string) => s.replace(/[ؐ-ًؚ-ٰٟۖ-ۭـ]/g, '').replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/\s/g, '');
export const arNorm = strip;
export const isArabic = (s: string) => /[؀-ۿ]/.test(s);

// ---------- mushaf layout (Madinah 1405, QPC V1 page fonts) ----------
export type MLine = ['h', number] | ['b'] | ['t', [number, number, number, string][]];
const mushafCache = new Map<number, Promise<MLine[]>>();
const fontReady = new Map<number, Promise<unknown>>();
export function loadMushafPage(p: number) {
  if (!mushafCache.has(p)) mushafCache.set(p, fetch(`${D}/mushaf/p${p}.json?v=${index?.mushafVersion}`).then((r) => r.json()));
  if (!fontReady.has(p)) {
    const f = new FontFace('qpc' + p, `url(${import.meta.env.BASE_URL}fonts/qpc-v1/p${p}.woff2)`, { display: 'block' });
    fontReady.set(p, f.load().then((ff) => { (document.fonts as any).add(ff); }));
  }
  const both = Promise.all([mushafCache.get(p)!, fontReady.get(p)!]).then(([l]) => l);
  both.catch(() => { mushafCache.delete(p); fontReady.delete(p); }); // offline: allow a retry
  return both;
}
