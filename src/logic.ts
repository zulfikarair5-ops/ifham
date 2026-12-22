import { computed } from '@preact/signals';
import { idx, loadCoverage, coverageSync, type Card } from './data';
import { state } from './store';

export const selected = (c: Card) => state.value.cats.includes(c.cat);

export const knownFreq = computed(() => {
  const k = state.value.known; let n = 0;
  for (const c of idx().cards) if (k[c.id]) n += c.freq;
  return n;
});
export const coveragePct = computed(() => (knownFreq.value / idx().total) * 100);

export async function portionCoverage() {
  const cov = await loadCoverage();
  const k = state.value.known;
  const juz = Array(31).fill(0), surah = Array(115).fill(0);
  for (const [id, v] of cov) { if (!k[id]) continue; for (const [j, c] of v.juz) juz[j] += c; for (const [s, c] of v.surah) surah[s] += c; }
  const ix = idx();
  return { juz: juz.map((n, i) => (i ? (n / ix.juzTotal[i]) * 100 : 0)), surah: surah.map((n, i) => (i ? (n / ix.surahTotal[i]) * 100 : 0)) };
}

export async function unknownIn(kind: 'juz' | 'surah', n: number) {
  const cov = await loadCoverage();
  const k = state.value.known, out: { card: Card; count: number }[] = [];
  for (const c of idx().cards) {
    if (k[c.id]) continue;
    const v = cov.get(c.id); const hit = v?.[kind].find((p) => p[0] === n);
    if (hit) out.push({ card: c, count: hit[1] });
  }
  return out.sort((a, b) => b.count - a.count);
}

export function catProgress() {
  const k = state.value.known, out: Record<string, { known: number; total: number; occ: number; occKnown: number }> = {};
  for (const c of idx().cards) {
    const o = (out[c.cat] ||= { known: 0, total: 0, occ: 0, occKnown: 0 });
    o.total++; o.occ += c.freq; if (k[c.id]) { o.known++; o.occKnown += c.freq; }
  }
  return out;
}

export const fmt = (n: number) => n.toLocaleString('ms-MY');
export const pct = (n: number) => (n >= 99.95 ? '100' : n < 10 ? n.toFixed(1) : Math.floor(n).toString());

export const impactPct = (freq: number, total: number) => { const v = (freq / total) * 100; return v >= 1 ? v.toFixed(1) : v >= 0.01 ? v.toFixed(2) : '<0.01'; };
export const todayCount = (known: Record<string, number>) => { const t = new Date(); t.setHours(0, 0, 0, 0); const ms = t.getTime(); return Object.values(known).filter((v) => v >= ms).length; };

// ---------- focus mode: learn only the words of one juz / surah ----------
const focusCache = new Map<string, Card[]>();
export function focusList(kind: 'juz' | 'surah', n: number): Card[] {
  const key = kind + n; const hit = focusCache.get(key); if (hit) return hit;
  const cov = coverageSync(); if (!cov) return [];
  const rows: { c: Card; n: number }[] = [];
  for (const c of idx().cards) { const h = cov.get(c.id)?.[kind].find((p) => p[0] === n); if (h) rows.push({ c, n: h[1] }); }
  const list = rows.sort((a, b) => b.n - a.n || a.c.order - b.c.order).map((r) => r.c);
  focusCache.set(key, list); return list;
}
export const focusLabel = (f: { kind: 'juz' | 'surah'; n: number }, surahMs: (n: number) => string) => (f.kind === 'juz' ? `Juz ${f.n}` : surahMs(f.n));
const NONE: ReadonlySet<string> = new Set();
/** words the session draws from, and where the learner is in them */
function queue(): { list: Card[]; at: number } {
  const s = state.value;
  if (!s.focus) return { list: idx().cards, at: Math.max(0, s.cursor - 1) };
  const list = focusList(s.focus.kind, s.focus.n);
  return { list, at: Math.max(0, list.findIndex((c) => c.order === s.focus!.cur)) };
}
const learnable = (c: Card, not: ReadonlySet<string>) => selected(c) && !state.value.known[c.id] && !not.has(c.id);
const byDue = (list: Card[], not: ReadonlySet<string>) => {
  const { skip } = state.value;
  return list.filter((c) => skip[c.id] && learnable(c, not)).sort((a, b) => skip[a.id].due - skip[b.id].due || a.order - b.order);
};
/** next new word from the learner's place; skipped words only when nothing new is left */
export function nextCard(not: ReadonlySet<string> = NONE): Card | undefined {
  const { list, at } = queue(), { skip } = state.value;
  for (let k = 0; k < list.length; k++) { const c = list[(at + k) % list.length]; if (!skip[c.id] && learnable(c, not)) return c; }
  return byDue(list, not)[0];
}
/** a skipped word whose waiting time is over */
export const returningCard = (not: ReadonlySet<string> = NONE): Card | undefined => {
  const c = byDue(queue().list, not)[0];
  return c && state.value.skip[c.id].due <= state.value.sess ? c : undefined;
};
/** the card to show now (Home / Sambung) */
export const currentCard = () => nextCard();
