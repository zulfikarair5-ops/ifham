// One-off: download Madinah mushaf page layout (15 lines, QPC V1 glyphs) and the
// QPC V1 page fonts (King Fahd Complex, Madinah 1405 print).
// Layout: github.com/zonetecde/mushaf-layout ; fonts: github.com/quran/quran.com-frontend-next
import fs from 'node:fs';
const L = 'https://raw.githubusercontent.com/zonetecde/mushaf-layout/main/mushaf/page-';
const F = 'https://raw.githubusercontent.com/quran/quran.com-frontend-next/production/public/fonts/quran/hafs/v1/woff2/p';
fs.mkdirSync('public/fonts/qpc-v1', { recursive: true });
const pages = [];
const get = async (u, bin) => { for (let i = 0; i < 4; i++) { const r = await fetch(u); if (r.ok) return bin ? Buffer.from(await r.arrayBuffer()) : r.json(); await new Promise((s) => setTimeout(s, 1000 * (i + 1))); } throw new Error('gagal ' + u); };
for (let p = 1; p <= 604; p += 8) {
  await Promise.all(Array.from({ length: Math.min(8, 605 - p) }, async (_, k) => {
    const n = p + k;
    const d = await get(L + String(n).padStart(3, '0') + '.json');
    pages[n - 1] = d.lines.map((l) => l.type === 'surah-header' ? ['h', +l.surah] : l.type === 'basmala' ? ['b'] : ['t', l.words.map((w) => { const [s, a, i] = w.location.split(':').map(Number); return [s, a, i, w.qpcV1]; })]);
    const f = 'public/fonts/qpc-v1/p' + n + '.woff2';
    if (!fs.existsSync(f)) fs.writeFileSync(f, await get(F + n + '.woff2', true));
  }));
  process.stdout.write('.');
}
fs.writeFileSync('data-src/mushaf-v1.json', JSON.stringify(pages));
console.log('\nsiap', pages.length);
