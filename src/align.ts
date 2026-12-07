// Find the Malay words in a Basmeih translation that render a given Arabic word.
// The translation has no word alignment, so this matches the Malay meanings of the
// word's parts (lemmas) against the translation, with light Malay stemming, and picks
// the match nearest to where the word sits in the ayah.
import type { Card } from './data';

export interface Span { start: number; end: number }

const STOP = new Set(['yang', 'dan', 'atau', 'ia', 'itu', 'ini', 'di', 'ke', 'dari', 'daripada', 'pada', 'kepada', 'untuk', 'bagi', 'dengan', 'oleh', 'nya', 'akan', 'telah', 'sudah', 'adalah', 'sesuatu', 'suatu', 'satu', 'se', 'lagi', 'pun', 'juga', 'tidak', 'bukan', 'dalam', 'atas', 'hal', 'secara', 'sebagai', 'kerana', 'orang', 'benda', 'perkara', 'seorang']);
const CONTENT = new Set(['verb', 'noun', 'adj', 'propn']);

const PREFIXES: [string, string[]][] = [
  ['memper', ['']], ['meng', ['', 'k']], ['meny', ['s']], ['mem', ['', 'p']], ['men', ['', 't']], ['me', ['']],
  ['peng', ['', 'k']], ['peny', ['s']], ['pem', ['', 'p']], ['pen', ['', 't']], ['per', ['']], ['pe', ['']],
  ['ber', ['']], ['be', ['']], ['ter', ['']], ['di', ['']], ['ke', ['']], ['se', ['']],
];
const SUFFIXES = ['kannya', 'nya', 'lah', 'kah', 'kan', 'an', 'i'];

/** possible root forms of a Malay word */
export function stems(word: string): Set<string> {
  let w = word.toLowerCase().replace(/[’']/g, '');
  const dash = w.indexOf('-'); if (dash > 0) w = w.slice(0, dash); // orang-orang → orang, perkara-perkara
  const out = new Set<string>([w]);
  const bases = [w];
  for (const s of SUFFIXES) if (w.endsWith(s) && w.length - s.length >= 3) bases.push(w.slice(0, -s.length));
  for (const b of bases) {
    out.add(b);
    for (const [p, add] of PREFIXES) if (b.startsWith(p) && b.length - p.length >= 3) for (const a of add) out.add(a + b.slice(p.length));
  }
  for (const s of [...out]) if (s.length < 3 && s !== w) out.delete(s);
  return out;
}

const words = (t: string) => { const r: { w: string; start: number; end: number }[] = []; const re = /[\p{L}\p{N}’'-]+/gu; let m; while ((m = re.exec(t))) r.push({ w: m[0], start: m.index, end: m.index + m[0].length }); return r; };

function keywords(c: Card): string[] {
  const text = c.meaning.replace(/\([^)]*\)/g, ' ').toLowerCase();
  const ws = text.split(/[^\p{L}-]+/u).filter(Boolean);
  if (!CONTENT.has(c.cat)) return ws.filter((w) => w.length >= 2 && w !== 'yang');
  const k = ws.filter((w) => !STOP.has(w) && w.length >= 3);
  return k.length ? k : ws.filter((w) => w.length >= 3);
}

/**
 * @param tr       the ayah translation
 * @param cards    the lemmas of the highlighted Arabic word
 * @param pos      index of the Arabic word in the ayah
 * @param nWords   number of Arabic words in the ayah
 */
export function alignWord(tr: string, cards: Card[], pos: number, nWords: number): Span[] {
  const toks = words(tr);
  if (!toks.length || !cards.length) return [];
  const tokStems = toks.map((t) => stems(t.w));
  const expected = ((pos + 0.5) / nWords) * toks.length;
  const useful = cards.filter((c) => !/penentu "al-"/.test(c.meaning));
  const tiers = [useful.filter((c) => CONTENT.has(c.cat)), useful.filter((c) => !CONTENT.has(c.cat))];
  const plain = toks.map((t) => { const w = t.w.toLowerCase(); const d = w.indexOf('-'); const b = d > 0 && w.slice(d + 1) === w.slice(0, d) ? w.slice(0, d) : w; return new Set([b, b.replace(/(nya|lah|kah)$/, '')]); });
  const limit = Math.max(4, toks.length * 0.5);
  for (const tier of tiers) {
    let best: { i: number; d: number; card: Card } | null = null;
    const content = tier === tiers[0];
    for (const c of tier) {
      const kw = keywords(c);
      const ks = kw.map(stems);
      toks.forEach((_, i) => {
        const ok = content ? ks.some((k) => [...k].some((s) => tokStems[i].has(s))) : kw.some((k) => plain[i].has(k.replace(/^-/, '')));
        if (!ok) return;
        const d = Math.abs(i + 0.5 - expected);
        if (d > limit) return;
        if (!best || d < best.d) best = { i, d, card: c };
      });
    }
    if (best) {
      const b = best as { i: number; d: number; card: Card };
      // extend to neighbouring tokens that belong to the same meaning (e.g. "pemberi petunjuk")
      const kb = keywords(b.card); const ks = kb.map(stems);
      const hit = (i: number) => i >= 0 && i < toks.length && (content ? ks.some((k) => [...k].some((s) => tokStems[i].has(s))) : kb.some((k) => plain[i].has(k)));
      let a = b.i, z = b.i;
      while (hit(a - 1)) a--;
      while (hit(z + 1)) z++;
      return [{ start: toks[a].start, end: toks[z].end }];
    }
  }
  return [];
}
