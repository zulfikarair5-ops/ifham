import { useEffect, useState } from 'preact/hooks';
import { idx } from '../data';
import { state, knownCount } from '../store';
import { coveragePct, portionCoverage, catProgress, fmt, pct } from '../logic';
import { go, Bar, LargeTitle, Row } from '../ui';

const juzStyle = (p: number) => {
  if (p <= 0) return { background: 'var(--surface)', color: 'var(--muted)' };
  const a = 0.15 + 0.85 * (p / 100);
  return { background: `rgba(200,244,58,${a.toFixed(2)})`, color: p > 40 ? '#0B0B0C' : 'var(--text)' };
};
const DAY = ['A', 'I', 'S', 'R', 'K', 'J', 'S'];

function last7(known: Record<string, number>) {
  const out: { d: Date; n: number }[] = [];
  const t = new Date(); t.setHours(0, 0, 0, 0);
  for (let i = 6; i >= 0; i--) { const d = new Date(t); d.setDate(t.getDate() - i); out.push({ d, n: 0 }); }
  const start = out[0].d.getTime();
  for (const v of Object.values(known)) { if (v < start) continue; const i = Math.floor((v - start) / 864e5); if (i >= 0 && i < 7) out[i].n++; }
  return out;
}

export function Progress() {
  const ix = idx();
  const [pc, setPc] = useState<{ juz: number[]; surah: number[] } | null>(null);
  useEffect(() => { portionCoverage().then(setPc); }, [state.value.known]);
  const cov = coveragePct.value;
  const cp = catProgress();
  const week = last7(state.value.known);
  const max = Math.max(1, ...week.map((w) => w.n));
  const total = week.reduce((n, w) => n + w.n, 0);

  return (
    <div class="stack">
      <LargeTitle title="Kemajuan" />
      <div class="panel">
        <div class="foot muted">Liputan Al-Quran</div>
        <div class="display">{pct(cov)}<small>%</small></div>
        <Bar value={cov} />
        <div class="foot muted" style={{ marginTop: '10px' }}>{fmt(Math.round((cov / 100) * ix.total))} daripada {fmt(ix.total)} kalimah dalam mushaf kini anda fahami</div>
      </div>

      <div class="section">7 hari lepas · {fmt(total)} perkataan</div>
      <div class="panel week" role="img" aria-label={`Perkataan baharu 7 hari lepas: ${week.map((w) => w.n).join(', ')}`}>
        {week.map((w, i) => (
          <div class="wk" key={i}>
            <span class="wn">{w.n || ''}</span>
            <i class={i === 6 ? 'today' : ''} style={{ height: `${Math.max(4, (w.n / max) * 100)}%` }} />
            <span class="wd">{DAY[w.d.getDay()]}</span>
          </div>
        ))}
      </div>

      <div class="section">30 juzuk</div>
      <div class="juzgrid">
        {Array.from({ length: 30 }, (_, i) => { const p = pc ? pc.juz[i + 1] : 0; return (
          <button class="juz" style={juzStyle(p)} key={i} onClick={() => go(`/baca/juz/${i + 1}`)} aria-label={`Juz ${i + 1}: ${pct(p)}%`}>
            {i + 1}<small>{pc ? pct(p) + '%' : ''}</small>
          </button>
        ); })}
      </div>

      <div class="section">Ikut jenis kata</div>
      <div class="panel stack" style={{ gap: '16px' }}>
        {ix.cats.map((c) => { const p = cp[c.id]; const v = p ? (p.occKnown / p.occ) * 100 : 0; return (
          <div key={c.id}>
            <div class="row sub" style={{ marginBottom: '6px' }}><span class="grow b">{c.ms}</span><span class="muted">{fmt(p?.known || 0)}/{fmt(p?.total || 0)}</span><span class="b" style={{ width: '48px', textAlign: 'right' }}>{pct(v)}%</span></div>
            <Bar value={v} />
          </div>
        ); })}
      </div>

      <div class="group">
        <Row href="#/perkataan?t=faham" title="Senarai sudah faham" right={<span class="muted">{fmt(knownCount.value)}</span>} />
      </div>
    </div>
  );
}
