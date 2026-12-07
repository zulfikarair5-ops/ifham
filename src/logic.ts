import { computed } from '@preact/signals';
import { idx, loadCoverage, type Card } from './data';
import { state } from './store';

export const selected = (c: Card) => state.value.cats.includes(c.cat);

/** first card at or after `order` that is selected and not yet known */
export function nextCard(fromOrder: number): Card | undefined {
  const cards = idx().cards, s = state.value;
  for (let i = Math.max(0, fromOrder - 1); i < cards.length; i++) { const c = cards[i]; if (s.cats.includes(c.cat) && !s.known[c.id]) return c; }
  for (let i = 0; i < Math.min(fromOrder - 1, cards.length); i++) { const c = cards[i]; if (s.cats.includes(c.cat) && !s.known[c.id]) return c; }
  return undefined;
}
export function prevCard(beforeOrder: number): Card | undefined {
  const cards = idx().cards, s = state.value;
  for (let i = beforeOrder - 2; i >= 0; i--) { const c = cards[i]; if (s.cats.includes(c.cat)) return c; }
  return undefined;
}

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
