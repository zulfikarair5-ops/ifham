import { useEffect, useState } from 'preact/hooks';
import { surahName, juzList, type Card } from '../data';
import { state, save } from '../store';
import { portionCoverage, unknownIn, currentCard, fmt, pct } from '../logic';
import { go, back, Bar, TopBar, Skeleton, Empty, IconArrow, IconBook, IconChevron } from '../ui';
import { startSession } from './Card';

const juzStart = (j: number) => { const x = juzList()[j - 1] || [1, 1]; return `${x[0]}?a=${x[1]}`; };

/** one surah or juz: coverage, read, learn its words */
export function Portion({ kind, n }: { kind: 'juz' | 'surah'; n: number }) {
  const [list, setList] = useState<{ card: Card; count: number }[] | null>(null);
  const [pc, setPc] = useState<number | null>(null);
  const [limit, setLimit] = useState(60);
  useEffect(() => { unknownIn(kind, n).then(setList); portionCoverage().then((p) => setPc(p[kind][n])); }, [kind, n, state.value.known]);
  const f = state.value.focus;
  const focused = f && f.kind === kind && f.n === n;
  const startFocus = () => { save({ focus: { kind, n } }); const c = currentCard(); if (c) { startSession(); go(`/kad/${c.id}?s=1`); } };
  const S = kind === 'surah' ? surahName(n) : null;
  const what = kind === 'juz' ? 'juzuk' : 'surah';
  return (
    <div class="stack">
      <TopBar title={S ? S.ms : `Juz ${n}`} onBack={() => back('/baca')} right={S ? <span class="ar title-ar" lang="ar">{S.ar}</span> : undefined} />
      <div class="panel">
        <div class="big">{pc === null ? '…' : pct(pc)}%</div>
        <div class="foot muted" style={{ marginBottom: '10px' }}>perkataan dalam {what} ini anda fahami{S ? ` · ${S.ayat} ayat` : ''}</div>
        <Bar value={pc || 0} />
      </div>
      <button class="btn btn-accent" onClick={() => go(`/baca/${S ? n : juzStart(n)}`)}>
        <span>Baca {what} ini</span><span class="arrow"><IconBook /></span>
      </button>
      {list && list.length > 0 && (
        <button class="btn btn-dark" onClick={startFocus}>
          <span>{focused ? 'Sambung belajar' : 'Belajar perkataan'} {what} ini</span><IconArrow />
        </button>
      )}
      <div class="section">Belum difahami · {list ? fmt(list.length) : '…'}</div>
      <div class="foot muted" style={{ margin: '-6px 4px 2px' }}>Disusun ikut kekerapan dalam {what} ini.</div>
      {!list ? <Skeleton rows={5} /> : !list.length ? <Empty title="Alhamdulillah!">Semua perkataan dalam {what} ini sudah difahami.</Empty> : (
        <div class="group">
          {list.slice(0, limit).map(({ card: c, count }) => (
            <a class="lrow word" href={`#/kad/${c.id}`} key={c.id}>
              <span class="ar" lang="ar">{c.lemma}</span>
              <div class="grow"><div class="t">{c.meaning || '—'}</div><div class="s">{c.root ? <bdi lang="ar">{c.root}</bdi> : 'tanpa akar'} · {count} kali di sini</div></div>
              <span class="chev"><IconChevron /></span>
            </a>
          ))}
        </div>
      )}
      {list && list.length > limit && <button class="btn btn-dark btn-sm center-btn" onClick={() => setLimit(limit + 100)}>Lagi · {fmt(list.length - limit)} berbaki</button>}
    </div>
  );
}
