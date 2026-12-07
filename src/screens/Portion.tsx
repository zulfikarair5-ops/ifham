import { useEffect, useState } from 'preact/hooks';
import { surahName, type Card } from '../data';
import { state, save } from '../store';
import { portionCoverage, unknownIn, currentCard, fmt, pct } from '../logic';
import { go, back, Bar, TopBar, IconArrow, IconBook } from '../ui';
import { startSession } from './Card';


/** one surah or juz: coverage, read, learn its words */
export function Portion({ kind, n }: { kind: 'juz' | 'surah'; n: number }) {
  const [list, setList] = useState<{ card: Card; count: number }[] | null>(null);
  const [pc, setPc] = useState<number | null>(null);
  useEffect(() => { unknownIn(kind, n).then(setList); portionCoverage().then((p) => setPc(p[kind][n])); }, [kind, n, state.value.known]);
  const f = state.value.focus;
  const focused = f && f.kind === kind && f.n === n;
  const startFocus = () => { save({ focus: { kind, n } }); const c = currentCard(); if (c) { startSession(); go(`/kad/${c.id}?s=1`); } };
  const S = kind === 'surah' ? surahName(n) : null;
  const what = kind === 'juz' ? 'juzuk' : 'surah';
  return (
    <div class="stack">
      <TopBar title={S ? S.ms : `Juz ${n}`} onBack={() => back(S ? '/baca' : '/kemajuan')} right={S ? <span class="ar title-ar" lang="ar">{S.ar}</span> : undefined} />
      <div class="panel">
        <div class="big">{pc === null ? '…' : pct(pc)}%</div>
        <div class="foot muted" style={{ marginBottom: '10px' }}>perkataan dalam {what} ini anda fahami{S ? ` · ${S.ayat} ayat` : ''}</div>
        <Bar value={pc || 0} />
      </div>
      {S && (
        <button class="btn btn-accent" onClick={() => go(`/baca/${n}`)}>
          <span>Baca surah ini</span><span class="arrow"><IconBook /></span>
        </button>
      )}
      {list && list.length > 0 && (
        <button class={'btn ' + (S ? 'btn-dark' : 'btn-accent')} onClick={startFocus}>
          <span>{focused ? 'Sambung belajar' : 'Belajar perkataan'} {what} ini</span><IconArrow />
        </button>
      )}
    </div>
  );
}
