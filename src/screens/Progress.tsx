import { useEffect, useState } from 'preact/hooks';
import { idx, surahList, surahName, juzList, type Card } from '../data';

const juzStart = (j: number) => { const x = juzList()[j - 1] || [1, 1]; return `${x[0]}?a=${x[1]}`; };
import { state, knownCount, save } from '../store';
import { coveragePct, portionCoverage, unknownIn, catProgress, currentCard, fmt, pct } from '../logic';
import { go, back, Bar, TopBar, IconArrow, IconBook } from '../ui';

const juzStyle = (p: number) => {
  if (p <= 0) return { background: 'var(--surface)', color: 'var(--muted)' };
  const a = 0.12 + 0.88 * (p / 100);
  return { background: `rgba(200,244,58,${a.toFixed(2)})`, color: p > 45 ? '#0B0B0C' : 'var(--text)' };
};

export function Progress() {
  const ix = idx();
  const [pc, setPc] = useState<{ juz: number[]; surah: number[] } | null>(null);
  const [sort, setSort] = useState<'mushaf' | 'pct'>('mushaf');
  useEffect(() => { portionCoverage().then(setPc); }, [state.value.known]);
  const cov = coveragePct.value;
  const cp = catProgress();
  const surahs = [...surahList()];
  if (pc && sort === 'pct') surahs.sort((a, b) => pc.surah[b.n] - pc.surah[a.n]);

  return (
    <div class="stack" style={{ gap: '14px' }}>
      <div class="topbar"><div class="title" style={{ fontSize: '30px' }}>Kemajuan</div></div>
      <div class="panel accent">
        <div class="label" style={{ color: 'inherit', opacity: 0.6 }}>Liputan seluruh Al-Quran</div>
        <div class="display" style={{ fontSize: '72px' }}>{pct(cov)}<small>%</small></div>
        <div style={{ fontWeight: 700 }}>{fmt(knownCount.value)} daripada {fmt(ix.cards.length)} perkataan difahami</div>
      </div>
      <a class="setrow" href="#/faham" style={{ borderRadius: '24px' }}><span class="t">Senarai sudah faham</span><span class="s">{fmt(knownCount.value)}</span><IconArrow size={20} /></a>

      <div class="h2" style={{ marginTop: '14px' }}>30 Juzuk</div>
      <div class="juzgrid">
        {Array.from({ length: 30 }, (_, i) => { const p = pc ? pc.juz[i + 1] : 0; return (
          <button class="juz" style={juzStyle(p)} key={i} onClick={() => go(`/kemajuan/juz/${i + 1}`)} aria-label={`Juz ${i + 1}: ${pct(p)}%`}>
            {i + 1}<small>{pc ? pct(p) + '%' : ''}</small>
          </button>
        ); })}
      </div>

      <div class="h2">Ikut kategori</div>
      <div class="panel stack" style={{ gap: '14px' }}>
        {ix.cats.map((c) => { const p = cp[c.id]; const v = p ? (p.occKnown / p.occ) * 100 : 0; return (
          <div key={c.id}>
            <div class="row" style={{ fontSize: '14px', fontWeight: 700, marginBottom: '6px' }}><span class="grow">{c.ms}</span><span class="muted" style={{ fontWeight: 600 }}>{p?.known}/{p?.total}</span><span style={{ width: '44px', textAlign: 'right' }}>{pct(v)}%</span></div>
            <Bar value={v} />
          </div>
        ); })}
      </div>

      <div class="row" style={{ marginTop: '14px' }}>
        <div class="h2 grow" style={{ margin: '0 4px' }}>114 Surah</div>
        <div class="seg">
          <button class={sort === 'mushaf' ? 'on' : ''} onClick={() => setSort('mushaf')}>Mushaf</button>
          <button class={sort === 'pct' ? 'on' : ''} onClick={() => setSort('pct')}>Peratus</button>
        </div>
      </div>
      <div class="stack" style={{ gap: '8px' }}>
        {surahs.map((s) => { const p = pc ? pc.surah[s.n] : 0; return (
          <a class="surahrow" href={`#/kemajuan/surah/${s.n}`} key={s.n}>
            <span class="no">{s.n}</span>
            <div class="grow">
              <div class="row" style={{ gap: '8px' }}><span class="nm grow">{s.ms}</span><span class="ar" lang="ar">{s.ar}</span></div>
              <div style={{ marginTop: '6px' }}><Bar value={p} /></div>
            </div>
            <span class="p">{pct(p)}%</span>
          </a>
        ); })}
      </div>
    </div>
  );
}

export function Portion({ kind, n }: { kind: 'juz' | 'surah'; n: number }) {
  const [list, setList] = useState<{ card: Card; count: number }[] | null>(null);
  const [pc, setPc] = useState<number | null>(null);
  useEffect(() => { unknownIn(kind, n).then(setList); portionCoverage().then((p) => setPc(p[kind][n])); }, [kind, n, state.value.known]);
  const startFocus = () => { save({ focus: { kind, n } }); const c = currentCard(); if (c) go(`/kad/${c.id}?s=1`); };
  const title = kind === 'juz' ? `Juz ${n}` : `${surahName(n).ms}`;
  return (
    <div class="stack">
      <TopBar title={title} onBack={() => back('/kemajuan')} right={kind === 'surah' ? <span class="ar" lang="ar" style={{ fontSize: '24px' }}>{surahName(n).ar}</span> : undefined} />
      <div class="panel">
        <div class="row"><div class="display grow" style={{ fontSize: '52px' }}>{pc === null ? '…' : pct(pc)}<small>%</small></div></div>
        <div class="muted" style={{ fontWeight: 600, marginBottom: '10px' }}>perkataan dalam {kind === 'juz' ? 'juzuk' : 'surah'} ini difahami</div>
        <Bar value={pc || 0} />
      </div>
      {list && list.length > 0 && (
        <button class="btn btn-accent" onClick={startFocus}>
          <span>Belajar perkataan {kind === 'juz' ? 'juzuk' : 'surah'} ini</span><span class="arrow"><IconArrow /></span>
        </button>
      )}
      <button class="btn btn-light" onClick={() => go(`/baca/${kind === 'surah' ? n : juzStart(n)}`)}><IconBook size={22} />&nbsp; Baca {kind === 'surah' ? 'surah' : 'juzuk'} ini</button>
      <div class="h2">Belum difahami di sini <span class="muted" style={{ fontSize: '15px' }}>{list ? fmt(list.length) : ''}</span></div>
      <div class="muted" style={{ fontSize: '13px', margin: '-6px 4px 4px' }}>Disusun ikut kekerapan dalam {kind === 'juz' ? 'juzuk' : 'surah'} ini.</div>
      <div class="stack" style={{ gap: '8px' }}>
        {list?.slice(0, 300).map(({ card: c, count }) => (
          <a class="groupitem" href={`#/kad/${c.id}`} key={c.id}>
            <span class="ar" lang="ar">{c.lemma}</span>
            <div class="grow"><div class="t">{c.meaning || '—'}</div><div class="s">Kad {fmt(c.order)} · {c.root ? <bdi lang="ar">{c.root}</bdi> : 'tiada akar'}</div></div>
            <span class="tag">{count}×</span>
          </a>
        ))}
      </div>
    </div>
  );
}
