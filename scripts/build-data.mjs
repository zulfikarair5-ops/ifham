// Ifham data build: Tanzil Uthmani + Quranic Arabic Corpus morphology + Basmeih (JAKIM) translation
// Usage: node scripts/build-data.mjs  -> writes public/data/*
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC = path.join(ROOT, 'data-src');
const OUT = path.join(ROOT, 'public', 'data');
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');
const sha = (s, n = 8) => crypto.createHash('sha1').update(s).digest('hex').slice(0, n);

// KFGQPC Uthmanic Hafs has no glyph for U+06DF (small high rounded zero); it draws that sign as U+06E0
const J = (o) => JSON.stringify(o).replace(/\u06DF/g, '\u06E0');
const surahs = JSON.parse(read('surah.json'));
const cats = JSON.parse(read('categories.json')).categories;
const tags = JSON.parse(read('tags.json'));

// ---------- Juz boundaries (Mushaf Madinah) ----------
const JUZ = [[1,1],[2,142],[2,253],[3,93],[4,24],[4,148],[5,82],[6,111],[7,88],[8,41],[9,93],[11,6],[12,53],[15,1],[17,1],[18,75],[21,1],[23,1],[25,21],[27,56],[29,46],[33,31],[36,28],[39,32],[41,47],[46,1],[51,31],[58,1],[67,1],[78,1]];
const juzOf = (s, a) => { let j = 1; for (let i = 0; i < 30; i++) { const [js, ja] = JUZ[i]; if (s > js || (s === js && a >= ja)) j = i + 1; } return j; };

// ---------- Tanzil text ----------
const PAUSE = /^[ۖ-ۭ]+$/;
const tanzil = {}; // "s:a" -> array of display tokens (pause marks attached) ; words only for matching
for (const line of read('quran-uthmani.txt').split('\n')) {
  const p = line.split('|'); if (p.length < 3 || line.startsWith('#')) continue;
  const s = +p[0], a = +p[1];
  let toks = p[2].trim().split(' ').filter(Boolean);
  if (a === 1 && s !== 1 && s !== 9) toks = toks.slice(4); // basmala printed as surah header, not part of ayah 1 (as in Corpus)
  const words = [];
  for (const t of toks) { if (PAUSE.test(t) && words.length) words[words.length - 1] += ' ' + t; else words.push(t); }
  tanzil[s + ':' + a] = words;
}
const basmeih = {};
for (const line of read('basmeih-ms.txt').split('\n')) { const i = line.indexOf('|'), j = line.indexOf('|', i + 1); if (j < 0) continue; basmeih[line.slice(0, j).replace('|', ':')] = line.slice(j + 1); }

// ---------- Corpus morphology ----------
const PGN = /^[123][MF]?[SDP]$/;
// Pronouns without a lemma in the Corpus (attached and some independent ones) become synthetic lemmas.
// class key -> [display form, Malay meaning]
const PRON_CLASS = {
  'ه|3MS': ['ـهُۥ', 'dia (lelaki); -nya'], 'ها|3FS': ['ـهَا', 'dia (perempuan); -nya'], 'هما|3D': ['ـهُمَا', 'mereka berdua'], 'هم|3MP': ['ـهُمْ', 'mereka'], 'هن|3FP': ['ـهُنَّ', 'mereka (perempuan)'],
  'ك|2MS': ['ـكَ', 'engkau; -mu'], 'ك|2FS': ['ـكِ', 'engkau (perempuan); -mu'], 'كما|2D': ['ـكُمَا', 'kamu berdua'], 'كم|2MP': ['ـكُمْ', 'kamu (semua)'], 'كن|2FP': ['ـكُنَّ', 'kamu (perempuan)'],
  'ى|1S': ['ـِى / ـنِى', 'aku; -ku'], 'نا|1P': ['ـنَا', 'kami; kita'],
  'و|3MP': ['ـُوا / يَـ…ـُونَ', 'mereka (pelaku)'], 'و|2MP': ['ـُوا / تَـ…ـُونَ', 'kamu semua (pelaku)'],
  'ت|1S': ['ـْتُ', 'aku (pelaku)'], 'ت|2MS': ['ـْتَ', 'engkau (pelaku)'], 'ت|2FS': ['ـْتِ', 'engkau (perempuan, pelaku)'], 'تم|2MP': ['ـْتُمْ', 'kamu (pelaku)'], 'تما|2D': ['ـْتُمَا', 'kamu berdua (pelaku)'], 'تن|2FP': ['ـْتُنَّ', 'kamu (perempuan, pelaku)'],
  'ا|3D': ['ـَا / يَـ…ـَانِ', 'mereka berdua (pelaku)'], 'ا|2D': ['ـَا / تَـ…ـَانِ', 'kamu berdua (pelaku)'], 'ت|3FD': ['ـَتَا', 'mereka berdua (perempuan, pelaku)'],
  'ن|3FP': ['ـْنَ / يَـ…ـْنَ', 'mereka (perempuan, pelaku)'], 'ن|2FP': ['ـْنَ / تَـ…ـْنَ', 'kamu (perempuan, pelaku)'], 'ى|2FS': ['ـِى / ـِينَ', 'engkau (perempuan, pelaku)'],
  'هو|3MS': ['هُوَ', 'dia (lelaki)'], 'هى|3FS': ['هِىَ', 'dia (perempuan)'], 'هم!|3MP': ['هُمْ', 'mereka'], 'هما!|3D': ['هُمَا', 'mereka berdua'], 'هن!|3FP': ['هُنَّ', 'mereka (perempuan)'],
  'أنت|2MS': ['أَنتَ', 'engkau'], 'أنتما|2D': ['أَنتُمَا', 'kamu berdua'], 'أنتم|2MP': ['أَنتُمْ', 'kamu (semua)'], 'أنا|1S': ['أَنَا', 'aku; saya'], 'نحن|1P': ['نَحْنُ', 'kami; kita'],
};
const INDEP = new Set(['هو', 'هى', 'هم', 'هما', 'هن', 'أنت', 'أنتم', 'أنتما', 'أنا', 'نحن']);
function pronClass(form, pgn, suff) {
  let sk = form.replace(/[^ء-ي]/g, '').replace(/ي/g, 'ى');
  let p = pgn === '3MD' ? '3D' : pgn === '2MD' ? '2D' : pgn;
  if (!suff && INDEP.has(sk)) return (['هم', 'هما', 'هن'].includes(sk) ? sk + '!' : sk) + '|' + p;
  if (sk === 'هىه') return 'هى|3FS';
  if (p === '1S') return ['ت'].includes(sk) ? 'ت|1S' : 'ى|1S';
  if (p === '1P') return 'نا|1P';
  if (['وا', 'و', 'ون', 'ءو'].includes(sk) || (sk === 'ا' && p === '2MP')) return 'و|' + p;
  if (sk === 'تمو') sk = 'تم'; if (sk === 'كمو') sk = 'كم';
  if (sk === 'ان') sk = 'ا';
  if (sk === 'تا') return 'ت|3FD';
  if (sk === 'ن' && p === '3D') return 'ا|3D';
  const k = sk + '|' + p;
  return PRON_CLASS[k] ? k : null;
}
const tsv = (f) => read(f).trim().split('\n').slice(1).map((l) => l.split('\t'));
// Homographs the Corpus files under one lemma (labasa / labisa, dalla / dalla(w) ...): location -> own lemma, root and verb form.
const SPLIT = new Map(tsv('lemma-asing.tsv').map(([loc, lem, root, vf]) => [loc, { lem, root, vf: vf || null }]));
const segs = []; // {s,a,w,form,coarse,tag,feats,lem,root,vf,pgn,...}
for (const line of read('quran-morphology.txt').split('\n')) {
  if (!line) continue;
  const [loc, form, coarse, f] = line.split('\t');
  const [s, a, w] = loc.split(':').map(Number);
  const feats = f.split('|');
  const own = SPLIT.get(loc);
  const g = (k) => { const x = feats.find((t) => t.startsWith(k + ':')); return x ? x.slice(k.length + 1) : null; };
  const seg = { s, a, w, form, coarse, feats, tag: feats[0], lem: g('LEM'), root: g('ROOT'), vf: g('VF'), pgn: feats.find((t) => PGN.test(t)) || null, suff: feats.includes('SUFF'), pref: feats.includes('PREF') };
  if (own) { Object.assign(seg, own); SPLIT.delete(loc); }
  if (!seg.lem) {
    if (seg.tag === 'PRON') { const k = pronClass(form, seg.pgn, seg.suff); if (!k) { console.warn('unclassified pronoun', loc, form, f); continue; } seg.lem = 'PRON:' + k; seg.synthetic = PRON_CLASS[k][0]; seg.pgnKey = k.split('|')[1]; seg.builtinMeaning = PRON_CLASS[k][1]; }
    else if (seg.tag === 'INL') { seg.lem = form; }
    else continue; // ADDR suffix (kaf khitab) not counted
  }
  segs.push(seg);
}

if (SPLIT.size) throw new Error('lemma-asing.tsv: unknown location ' + [...SPLIT.keys()].join(', '));

// category of a segment
const catOf = (sg) => {
  if (sg.coarse === 'V') return 'verb';
  if (sg.coarse === 'P' || sg.tag === 'INTG') return 'part';
  if (sg.feats.includes('PN') || sg.tag === 'PN') return 'propn';
  if (['PRON', 'DEM', 'REL'].includes(sg.tag)) return 'pron';
  if (sg.feats.includes('ADJ')) return 'adj';
  return 'noun';
};
const posTag = (sg) => {
  if (sg.coarse === 'V') return sg.tag === 'IMPV' ? 'IMPV_V' : sg.tag; // PERF/IMPF/IMPV
  if (sg.coarse === 'P' || sg.tag === 'INTG') return sg.tag;
  for (const t of ['PN', 'PRON', 'DEM', 'REL', 'ACT_PCPL', 'PASS_PCPL', 'VN', 'T', 'LOC', 'NV', 'IMPN', 'ADJ']) if (sg.feats.includes(t)) return t;
  return 'N';
};

// ---------- Align Corpus words with Tanzil tokens ----------
const skel = (x) => x.replace(/[^ء-يٱ]/g, '');
const wordMap = {}; // "s:a" -> corpus word index (1-based) -> tanzil token index (0-based)
const corpusWords = {};
for (const sg of segs) { const k = sg.s + ':' + sg.a; (corpusWords[k] ??= {}); corpusWords[k][sg.w] = (corpusWords[k][sg.w] || '') + sg.form; }
// include forms of skipped segments for alignment
for (const line of read('quran-morphology.txt').split('\n')) { if (!line) continue; const [loc, form, , f] = line.split('\t'); if (f.includes('LEM:') || f.startsWith('PRON') || f.startsWith('INL')) continue; const [s, a, w] = loc.split(':'); const k = s + ':' + a; corpusWords[k] ??= {}; corpusWords[k][w] = (corpusWords[k][w] || '') + form; }
let mismatch = 0;
for (const k of Object.keys(tanzil)) {
  const t = tanzil[k], cw = corpusWords[k] || {};
  const n = Math.max(...Object.keys(cw).map(Number));
  const map = {};
  if (n === t.length) { for (let i = 1; i <= n; i++) map[i] = i - 1; }
  else {
    mismatch++;
    let j = 0;
    for (let i = 1; i <= n; i++) { map[i] = j; let acc = skel(t[j]); const target = skel(cw[i] || ''); while (acc.length < target.length && j + 1 < t.length) { j++; acc += skel(t[j]); } j++; }
  }
  wordMap[k] = map;
}
console.log('ayat needing merged alignment:', mismatch);

// ---------- Lemmas ----------
// The Corpus lemma of many verbs is an attested form (yaf'alu, fa'alat, uf'ul ...), not the dictionary form.
// lemma-kerja.tsv gives the 3MS madhi per id; lemma-gabung.json folds Corpus lemmas that turn out to be the same verb (old id -> kept id).
const MADHI = new Map(read('lemma-kerja.tsv').trim().split('\n').slice(1).map((l) => { const [id, , madhi] = l.split('\t'); return [id, madhi]; }));
const MERGE = JSON.parse(read('lemma-gabung.json'));
// kerja-betul.tsv: verb form (bab) where the Corpus gives none or a wrong one (R1/R4 = quadriliteral), and the marfu' mudhari' where only a majzum/mansub one is attested.
const VERB_FIX = new Map(tsv('kerja-betul.tsv').map(([id, , bab, mudhari]) => [id, { bab, mudhari }]));
// kata-nama.tsv: headwords that are themselves plural/dual (the rest are singular), and the word type where the Corpus wrongly says masdar.
const NOUN_FIX = new Map(tsv('kata-nama.tsv').map(([id, kata, bil, jenis]) => [id, { kata, bil, jenis }]));
// verbs whose madhi is not in use: shown as they are, never labelled madhi
const NO_MADHI = { 'يَذَرُ': "Fi'l mudhari' — madhinya tidak digunakan", 'يَدَعُ': "Fi'l mudhari' — madhinya jarang digunakan", 'تَعالَ': "Fi'l amr sahaja", 'هاتِ': "Fi'l amr sahaja" };
// in a madhi, damma means passive, except the pattern fa'ula (hasuna)
const isPassive = (v) => /\u064f/.test(v) && !/^.\u064e.\u064f.\u064e$/.test(v);
const lemmas = new Map(); // key -> lemma
const wordLem = {}; // 's:a' -> [word index -> lemma[]]
for (const sg of segs) {
  const key = sg.lem + '|' + (sg.root || '');
  const ownId = 'L' + sha(key, 7), id = MERGE[ownId] || ownId;
  let L = lemmas.get(id);
  if (!L) { L = { builtinMeaning: sg.builtinMeaning, key, id, lemma: sg.synthetic || MADHI.get(id) || NOUN_FIX.get(id)?.kata || sg.lem, lemRaw: sg.lem, root: sg.root, synthetic: !!sg.synthetic, pgnKey: sg.pgnKey, freq: 0, cats: {}, pos: {}, vf: {}, pgn: {}, passive: 0, forms: {}, occ: [], occSet: new Set(), juz: {}, surah: {}, segForms: {} }; lemmas.set(id, L); }
  L.freq++;
  const c = catOf(sg); L.cats[c] = (L.cats[c] || 0) + 1;
  const p = posTag(sg); L.pos[p] = (L.pos[p] || 0) + 1;
  if (sg.vf) L.vf[sg.vf] = (L.vf[sg.vf] || 0) + 1;
  if (sg.pgn) L.pgn[sg.pgn] = (L.pgn[sg.pgn] || 0) + 1;
  if (sg.feats.includes('PASS')) L.passive++;
  // attested verb forms (segment level)
  if (sg.coarse === 'V') { const sk = sg.tag + ':' + (sg.pgn || '') + (sg.feats.includes('PASS') ? ':P' : ''); (L.segForms[sk] ??= {}); L.segForms[sk][sg.form] = (L.segForms[sk][sg.form] || 0) + 1; }
  const k = sg.s + ':' + sg.a, wi = wordMap[k][sg.w];
  const loc = `${sg.s}:${sg.a}:${wi}`;
  if (!L.occSet.has(loc)) { L.occSet.add(loc); L.occ.push(loc); const surface = tanzil[k][wi].split(' ')[0]; L.forms[surface] = (L.forms[surface] || 0) + 1; }
  { const wl = (wordLem[k] ??= []); const arr = (wl[wi] ??= []); if (!arr.includes(L)) arr.push(L); }
  const j = juzOf(sg.s, sg.a); L.juz[j] = (L.juz[j] || 0) + 1; L.surah[sg.s] = (L.surah[sg.s] || 0) + 1;
}
// ---------- Merge surface forms that differ only in tajwid marks ----------
// Uthmani text marks how a word joins the NEXT/PREVIOUS word: iqlab mim (ۢ ۭ),
// idgham shadda on the first letter, missing final sukun (ikhfa'/idgham),
// madd munfasil maddah on the last letter. Same word, same i'rab -> one form.
const tajwidKey = (f) => {
  let x = f.replace(/[ۭۢ]/g, ''); // iqlab mim
  x = x.replace(/^(.)ّ/u, '$1'); // idgham shadda on first letter
  x = x.replace(/ْ$/u, ''); // final sukun (absent before ikhfa/idgham)
  x = x.replace(/ٓ(?=[ا۟۠]*$)/u, ''); // madd munfasil
  return x;
};
const mergeForms = (forms) => {
  const g = new Map();
  for (const [f, n] of Object.entries(forms)) { const k = tajwidKey(f); const e = g.get(k) || { n: 0, v: [] }; e.n += n; e.v.push([f, n]); g.set(k, e); }
  return [...g.values()].map((e) => {
    // representative: most frequent spelling, without the joining marks (idgham shadda, iqlab mim)
    e.v.sort((a, b) => b[1] - a[1]);
    return [e.v[0][0].replace(/[ۭۢ]/g, '').replace(/^(.)ّ/u, '$1'), e.n];
  }).sort((a, b) => b[1] - a[1]);
};
const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1])[0]?.[0];
for (const L of lemmas.values()) { L.cat = top(L.cats); L.mainPos = NOUN_FIX.get(L.id)?.jenis || top(L.pos); }
for (const [f, m] of [['kerja-betul.tsv', VERB_FIX], ['kata-nama.tsv', NOUN_FIX]]) for (const id of m.keys()) if (!lemmas.has(id)) throw new Error(f + ': unknown card ' + id);

// ---------- Malay meanings ----------
const meanings = {};
const mfile = path.join(SRC, 'makna-lemma.csv');
if (fs.existsSync(mfile)) {
  for (const line of fs.readFileSync(mfile, 'utf8').split('\n').slice(1)) {
    if (!line.trim()) continue; const [id, , makna, status] = line.split('\t'); if (makna) meanings[id] = { m: makna.trim(), d: (status || 'draf').trim() !== 'disemak' };
  }
}

// ---------- Groups (root or standalone lemma), ordering ----------
const groups = new Map();
for (const L of lemmas.values()) {
  const gk = L.root ? 'r_' + sha('ROOT:' + L.root, 8) : 'l_' + L.id.slice(1);
  let G = groups.get(gk); if (!G) { G = { id: gk, root: L.root, lemmas: [], freq: 0 }; groups.set(gk, G); }
  G.lemmas.push(L); G.freq += L.freq; L.group = gk;
}
const gList = [...groups.values()].sort((a, b) => b.freq - a.freq || a.id.localeCompare(b.id));
for (const G of gList) G.lemmas.sort((a, b) => b.freq - a.freq || a.id.localeCompare(b.id));

// ---------- Sarf helpers ----------
const WAZAN = {
  1: ['فَعَلَ', 'يَفْعَلُ', '—', 'فَاعِل', 'مَفْعُول'],
  2: ['فَعَّلَ', 'يُفَعِّلُ', 'تَفْعِيل', 'مُفَعِّل', 'مُفَعَّل'],
  3: ['فَاعَلَ', 'يُفَاعِلُ', 'مُفَاعَلَة', 'مُفَاعِل', 'مُفَاعَل'],
  4: ['أَفْعَلَ', 'يُفْعِلُ', 'إِفْعَال', 'مُفْعِل', 'مُفْعَل'],
  5: ['تَفَعَّلَ', 'يَتَفَعَّلُ', 'تَفَعُّل', 'مُتَفَعِّل', 'مُتَفَعَّل'],
  6: ['تَفَاعَلَ', 'يَتَفَاعَلُ', 'تَفَاعُل', 'مُتَفَاعِل', 'مُتَفَاعَل'],
  7: ['ٱنفَعَلَ', 'يَنفَعِلُ', 'ٱنفِعَال', 'مُنفَعِل', 'مُنفَعَل'],
  8: ['ٱفْتَعَلَ', 'يَفْتَعِلُ', 'ٱفْتِعَال', 'مُفْتَعِل', 'مُفْتَعَل'],
  9: ['ٱفْعَلَّ', 'يَفْعَلُّ', 'ٱفْعِلَال', 'مُفْعَلّ', '—'],
  10: ['ٱسْتَفْعَلَ', 'يَسْتَفْعِلُ', 'ٱسْتِفْعَال', 'مُسْتَفْعِل', 'مُسْتَفْعَل'],
  11: ['ٱفْعَالَّ', 'يَفْعَالُّ', 'ٱفْعِيلَال', 'مُفْعَالّ', '—'],
  12: ['ٱفْعَوْعَلَ', 'يَفْعَوْعِلُ', 'ٱفْعِيعَال', 'مُفْعَوْعِل', '—'],
  R1: ['فَعْلَلَ', 'يُفَعْلِلُ', 'فَعْلَلَة', 'مُفَعْلِل', 'مُفَعْلَل'],
  R4: ['ٱفْعَلَلَّ', 'يَفْعَلِلُّ', 'ٱفْعِلَّال', 'مُفْعَلِلّ', '—'],
};
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const PGN_MS = { '1S': 'aku', '1P': 'kami', '2MS': 'engkau (lelaki)', '2FS': 'engkau (perempuan)', '2MP': 'kamu semua (lelaki)', '2FP': 'kamu semua (perempuan)', '2D': 'kamu berdua', '2MD': 'kamu berdua', '3MS': 'dia (lelaki)', '3FS': 'dia (perempuan)', '3MP': 'mereka (lelaki)', '3FP': 'mereka (perempuan)', '3D': 'mereka berdua', '3MD': 'mereka berdua (lelaki)', '3FD': 'mereka berdua (perempuan)' };
const babOf = (L) => VERB_FIX.get(L.id)?.bab || top(L.vf) || '1';
const babMs = (f) => (f === '1' ? 'Bab I (thulathi mujarrad)' : f === 'R1' ? "Ruba'i mujarrad" : f === 'R4' ? "Ruba'i mazid" : `Bab ${ROMAN[f]}`);
// Same root and bab, but the noun is not derived from the verb in the sense used in the Quran (verb id -> noun ids)
const UNRELATED = new Set([
  'L99d6aba|L96c5fc4', // بئس / بائس
  'L89b7963|L68e3d06', // نعم / ناعمة
  'Le21eb81|L3cee3d7', // عقر / عاقر
  'Lf6740ab|Lc0cc88b', // مرج / مارج
  'L5f810d0|L3f0e1a7', // فرض / فارض
  'L6c4d44b|L2a70a09', // طاب / طوبى
  'L5b1cd28|Ledad7d9', // تعال (marilah) / متعال
]);
const pickForm = (L, k) => { const o = L.segForms[k]; return o ? top(o) : null; };
// mudhari' in its plain (marfu') form: an attested one if there is one, else restore the damma on sound verbs
const mudhari = (L) => {
  const own = VERB_FIX.get(L.id)?.mudhari; if (own) return own;
  const o = L.segForms['IMPF:3MS']; if (!o) return null;
  const plain = Object.fromEntries(Object.entries(o).filter(([f]) => /[\u064fىي]\u0670?$/.test(f)));
  if (Object.keys(plain).length) return top(plain);
  const f = top(o), r = L.root || '';
  return r && !weak(r) && new Set(r).size === r.length ? f.replace(/[\u064b-\u0650\u0652]$/, '') + '\u064f' : f;
};
// amr: singular if attested, else the plural with its waw (the Corpus stores the waw as a separate pronoun)
const amr = (L) => {
  const s = pickForm(L, 'IMPV:2MS'); if (s) return s;
  const p = pickForm(L, 'IMPV:2MP'); if (!p || /[أء]$/.test(L.root || '')) return null; // final hamza: spelling of the plural varies
  return /\u064f$/.test(p) ? p + 'وا۟' : /\u064e$/.test(p) ? p + 'وْا۟' : p;
};
const weak = (r) => r && /[وىيءأؤئا]/.test(r);

function sarfOf(L, G) {
  const f = babOf(L), w = WAZAN[f];
  if (L.cat === 'verb') {
    const rel = (tag) => G.lemmas.find((x) => x !== L && x.pos[tag] && !NOUN_FIX.get(x.id)?.jenis && babOf(x) === f && !UNRELATED.has(L.id + '|' + x.id));
    return {
      bab: babMs(f), wazan: f === '1' ? undefined : w[0],
      table: [
        ['Madhi (lampau)', NO_MADHI[L.lemma] ? null : L.lemma, 'q'],
        ['Mudhari\' (kini)', mudhari(L), 'q'],
        ['Amr (perintah)', amr(L), 'q'],
        ['Masdar', rel('VN')?.lemma || null, 'q'],
        ['Isim fa\'il', rel('ACT_PCPL')?.lemma || null, 'q'],
        ['Isim maf\'ul', rel('PASS_PCPL')?.lemma || null, 'q'],
      ].filter((r) => r[1]),
      pattern: { madhi: w[0], mudhari: f === '1' ? null : w[1], masdar: f === '1' ? null : w[2], fail: w[3], maful: w[4] === '—' ? null : w[4] },
      passive: L.passive || 0,
      weak: weak(L.root),
    };
  }
  if (L.cat === 'noun' || L.cat === 'adj') {
    const deriv = ['VN', 'ACT_PCPL', 'PASS_PCPL'].find((t) => L.pos[t] && !NOUN_FIX.get(L.id)?.jenis);
    const out = {};
    if (deriv) { out.deriv = tags[deriv][0]; out.derivAr = tags[deriv][1]; out.bab = babMs(f); if (deriv === 'ACT_PCPL') out.wazan = w[3]; else if (deriv === 'PASS_PCPL') out.wazan = w[4] === '—' ? undefined : w[4]; else if (f !== '1') out.wazan = w[2];
      const verb = G.lemmas.find((x) => x.cat === 'verb' && babOf(x) === f && !UNRELATED.has(x.id + '|' + L.id)); if (verb) out.verb = verb.lemma; }
    return Object.keys(out).length ? out : null;
  }
  return null;
}
function baseOf(L) {
  const t = L.mainPos;
  if (L.synthetic) return INDEP.has(L.lemRaw.split(':')[1].split('|')[0].replace('!', '')) && !L.lemRaw.startsWith('PRON:ه|') ? `Kata ganti diri berasingan (dhamir munfasil), ${PGN_MS[L.pgnKey] || ''}` : `Kata ganti bersambung (dhamir muttasil), ${PGN_MS[L.pgnKey] || ''}`;
  if (L.cat === 'verb') return NO_MADHI[L.lemma] || `Fi'l madhi${isPassive(L.lemma) ? ' majhul (pasif)' : ''}, ${PGN_MS['3MS']} — bentuk kamus`;
  const g = Object.keys(L.pgn);
  const d = tags[t] ? tags[t][0] : 'Kata';
  if (L.cat === 'noun' || L.cat === 'adj') {
    const bil = NOUN_FIX.get(L.id)?.bil; if (bil) return `${d}, ${bil}`;
    const fem = L.lemma.endsWith('ة') || L.lemma.endsWith('ةٌ');
    return `${d}, mufrad${fem ? ' muannath' : ''}`;
  }
  return d;
}

// ---------- Write outputs ----------
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'roots'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'ayat'), { recursive: true });

const totalOcc = segs.length;
const juzTotal = Array(31).fill(0), surahTotal = Array(115).fill(0);
for (const sg of segs) { juzTotal[juzOf(sg.s, sg.a)]++; surahTotal[sg.s]++; }

// Kamus: 'Umdat al-Huffaz excerpts (word) + our Malay summaries based on Jabal's al-Mu'jam al-Ishtiqaqi (root).
// Malay = unofficial Claude draft. data-src/kamus-uj.json (verses quoted in the Arabic excerpts are corrected to the mushaf)
// Transition: roots/words not yet in kamus-uj.json fall back to the old al-Mufradat + Maqayis data (kamus.json).
const readK = (f) => { const p = path.join(SRC, f); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : { roots: {}, lemmas: {} }; };
const kamus = readK('kamus-uj.json'), kamusOld = readK('kamus.json');
const cards = [];
const cov = {}; // id -> "j:c,j:c;s:c,s:c"
let order = 0, missing = 0;
// Card numbers (the app teaches rarest first, see learningCards in src/data.ts): words seen at least RARE times first (still clustered by root), rarer ones after them.
const RARE = 10;
const all = gList.flatMap((G) => G.lemmas.map((L) => [G, L]));
for (const [G, L] of [...all.filter(([, L]) => L.freq >= RARE), ...all.filter(([, L]) => L.freq < RARE)]) {
    order++; L.order = order;
    const mm = meanings[L.id] || (L.builtinMeaning ? { m: L.builtinMeaning, d: true } : null);
    if (!mm) missing++;
    cards.push([L.id, L.lemma, G.id, G.root ? [...G.root].join(' ') : '', L.cat, L.freq, mm ? mm.m : '', mm ? (mm.d ? 1 : 0) : 1]);
    cov[L.id] = Object.entries(L.juz).map(([k, v]) => k + ':' + v).join(',') + ';' + Object.entries(L.surah).map(([k, v]) => k + ':' + v).join(',');
}
for (const G of gList) {
  const km = G.root && kamus.roots[G.root];
  const detail = {
    id: G.id, root: G.root ? [...G.root].join(' ') : null, freq: G.freq,
    ...(km ? { jab: km } : G.root && kamusOld.roots[G.root] ? { maq: kamusOld.roots[G.root] } : {}),
    lemmas: G.lemmas.map((L) => ({
      id: L.id, lemma: L.lemma, cat: L.cat, pos: L.mainPos, posMs: L.cat === 'verb' ? "Kata kerja (fi'l)" : (tags[L.mainPos] || ['Kata'])[0], posAr: L.cat === 'verb' ? 'فِعْل' : (tags[L.mainPos] || ['', ''])[1], freq: L.freq,
      base: baseOf(L), sarf: sarfOf(L, G),
      forms: mergeForms(L.forms).slice(0, 16),
      nForms: mergeForms(L.forms).length,
      occ: L.occ.join(','),
      ...(kamus.lemmas[L.id] ? { umd: (({ ar, ms, pg }) => ({ ar, ms, pg }))(kamus.lemmas[L.id]) } : !(G.root && kamus.roots[G.root]) && kamusOld.lemmas[L.id] ? { muf: (({ ar, ms, pg }) => ({ ar, ms, pg }))(kamusOld.lemmas[L.id]) } : {}),
    })),
  };
  fs.writeFileSync(path.join(OUT, 'roots', G.id + '.json'), J(detail));
}

for (const S of surahs) {
  const ay = [];
  for (let a = 1; a <= S.ayat; a++) { const k = S.n + ':' + a; const wl = wordLem[k] || []; ay.push([tanzil[k], basmeih[k] || '', tanzil[k].map((_, i) => (wl[i] || []).map((L) => L.order).join('.'))]); }
  fs.writeFileSync(path.join(OUT, 'ayat', S.n + '.json'), J(ay));
}

fs.writeFileSync(path.join(OUT, 'coverage.json'), JSON.stringify(cov));
fs.writeFileSync(path.join(OUT, 'surah.json'), JSON.stringify({ surahs, juz: JUZ, pages: JSON.parse(read('pages.json')) }));
{ // mushaf page layout (Madinah 1405, QPC V1 glyphs), one file per page
  const M = JSON.parse(read('mushaf-v1.json'));
  fs.mkdirSync(path.join(OUT, 'mushaf'), { recursive: true });
  M.forEach((pg, i) => fs.writeFileSync(path.join(OUT, 'mushaf', 'p' + (i + 1) + '.json'), JSON.stringify(pg)));
}
{ // Tafsir al-Jalalayn (Arabic), one file per surah, loaded only when the user opens it
  const T = JSON.parse(read('jalalain-ar.json'));
  fs.mkdirSync(path.join(OUT, 'tafsir'), { recursive: true });
  T.forEach((ay, i) => fs.writeFileSync(path.join(OUT, 'tafsir', (i + 1) + '.json'), JSON.stringify(ay)));
  // Malay translation of the Jalalayn excerpts (unofficial draft by Claude), only for surahs drafted so far
  const MS = JSON.parse(read('jalalain-ms.json'));
  const bySurah = {};
  for (const [k, v] of Object.entries(MS)) { const [s, a] = k.split(':').map(Number); (bySurah[s] ||= Array(surahs[s - 1].ayat).fill(''))[a - 1] = v; }
  fs.mkdirSync(path.join(OUT, 'tafsir-ms'), { recursive: true });
  for (const [s, arr] of Object.entries(bySurah)) fs.writeFileSync(path.join(OUT, 'tafsir-ms', s + '.json'), JSON.stringify(arr));
  fs.writeFileSync(path.join(OUT, 'tafsir-ms', 'index.json'), JSON.stringify(Object.keys(bySurah).map(Number)));
}
// Content hashes, not dates: phones keep their offline copy until the data really changes.
const hashDir = (...dirs) => { const h = crypto.createHash('sha1'); for (const d of dirs) for (const f of fs.readdirSync(path.join(OUT, d)).sort()) h.update(d + '/' + f).update(fs.readFileSync(path.join(OUT, d, f))); return h.digest('hex').slice(0, 10); };
const version = hashDir('roots', 'ayat', 'tafsir', 'tafsir-ms'), mushafVersion = hashDir('mushaf');
fs.writeFileSync(path.join(OUT, 'index.json'), J({ version, mushafVersion, ord: sha(cards.map((c) => c[0]).join(), 8), alias: MERGE, total: totalOcc, juzTotal, surahTotal, cats, cards }));
fs.writeFileSync(path.join(OUT, 'version.json'), JSON.stringify({ version }));

// worksheet for drafting meanings
const ws = ['id\tlemma\troot\tcat\tpos\tfreq'];
for (const G of gList) for (const L of G.lemmas) ws.push([L.id, L.lemma, L.root || '', L.cat, L.mainPos, L.freq].join('\t'));
fs.writeFileSync(path.join(ROOT, 'scripts', '.lemma-worksheet.tsv'), ws.join('\n'));
console.log({ version, lemmas: lemmas.size, groups: gList.length, occurrences: totalOcc, meaningsMissing: missing });
