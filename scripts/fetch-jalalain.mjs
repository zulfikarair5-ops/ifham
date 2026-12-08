// Fetch Tafsir al-Jalalayn (Arabic, al-Mahalli & al-Suyuti, classical / public domain)
// from the spa5k/tafsir_api mirror of QUL (Tarteel) resource 523, into data-src/jalalain-ar.json:
// an array of 114 surahs, each an array of ayah texts ('' where Jalalayn has no comment).
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const surahs = JSON.parse(fs.readFileSync(path.join(ROOT, 'data-src', 'surah.json'), 'utf8'));
const URL_ = (n) => `https://raw.githubusercontent.com/spa5k/tafsir_api/main/tafsir/ar-tafsir-al-jalalayn/${n}.json`;
const out = [];
for (const S of surahs) {
  const rows = await fetch(URL_(S.n)).then((r) => { if (!r.ok) throw new Error(S.n + ': ' + r.status); return r.json(); });
  const a = Array(S.ayat).fill('');
  for (const x of rows) if (x.ayah >= 1 && x.ayah <= S.ayat) a[x.ayah - 1] = x.text.replace(/\r/g, '').trim();
  out.push(a);
}
fs.writeFileSync(path.join(ROOT, 'data-src', 'jalalain-ar.json'), JSON.stringify(out));
console.log('jalalain:', out.flat().filter(Boolean).length, 'ayat with comment');
