import { useEffect, useState } from 'preact/hooks';
import { loadSurah, surahList, surahName, byOrder, type Ayah, type Card } from '../data';
import { state, save, setKnown } from '../store';
import { portionCoverage, fmt, pct } from '../logic';
import { go, back, route, toast, Bar, TopBar, IconArrow, IconCheck } from '../ui';

const BASMALA = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ';
const arNum = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);
const wordCards = (code: string | undefined): Card[] => (code ? code.split('.').filter(Boolean).map((o) => byOrder(+o)).filter(Boolean) : []);
const status = (cards: Card[], known: Record<string, number>) => {
  if (!cards.length) return '';
  const k = cards.filter((c) => known[c.id]).length;
  return k === cards.length ? ' k' : k ? ' p' : '';
};

export function ReadList() {
  const [pc, setPc] = useState<number[] | null>(null);
  useEffect(() => { portionCoverage().then((p) => setPc(p.surah)); }, [state.value.known]);
  const last = state.value.lastRead;
  return (
    <div class="stack" style={{ gap: '14px' }}>
      <div class="topbar"><div class="title" style={{ fontSize: '30px' }}>Baca</div></div>
      <div class="muted" style={{ fontSize: '14px', margin: '-8px 4px 0' }}>Perkataan yang sudah anda fahami ditanda <b style={{ color: 'var(--accent-text)' }}>hijau</b>. Ketik mana-mana perkataan untuk melihat maknanya.</div>
      {last > 0 && (
        <button class="btn btn-accent" onClick={() => go(`/baca/${last}`)}>
          <span>Sambung · {surahName(last).ms}</span><span class="arrow"><IconArrow /></span>
        </button>
      )}
      <div class="stack" style={{ gap: '8px' }}>
        {surahList().map((s) => { const p = pc ? pc[s.n] : 0; return (
          <a class="surahrow" href={`#/baca/${s.n}`} key={s.n}>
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

export function Reader({ n }: { n: number }) {
  const S = surahName(n);
  const [ayat, setAyat] = useState<Ayah[] | null>(null);
  const [sel, setSel] = useState<{ a: number; w: number } | null>(null);
  const [pc, setPc] = useState<number | null>(null);
  const known = state.value.known;
  const showTr = state.value.showTr;
  useEffect(() => {
    if (state.value.lastRead !== n) save({ lastRead: n });
    loadSurah(n).then((a) => {
      setAyat(a);
      const m = route.value.match(/[?&]a=(\d+)/);
      if (m) requestAnimationFrame(() => document.getElementById('a' + m[1])?.scrollIntoView({ block: 'start' }));
    });
  }, [n]);
  useEffect(() => { portionCoverage().then((p) => setPc(p.surah[n])); }, [n, known]);

  const onTap = (e: MouseEvent) => {
    const t = (e.target as HTMLElement).closest('[data-w]') as HTMLElement | null;
    if (t) setSel({ a: +t.dataset.a!, w: +t.dataset.w! });
  };
  const words = (ay: Ayah, ai: number) => ay[0].map((word, wi) => (
    <><span class={'w' + status(wordCards(ay[2]?.[wi]), known)} data-a={ai} data-w={wi}>{word}</span>{' '}</>
  ));

  return (
    <div>
      <TopBar title={S.ms} onBack={() => back('/baca')} right={<span class="ar" lang="ar" style={{ fontSize: '24px' }}>{S.ar}</span>} />
      <div class="panel" style={{ padding: '14px 18px', marginBottom: '12px' }}>
        <div class="row" style={{ fontSize: '13px', fontWeight: 700, marginBottom: '8px' }}>
          <span class="grow">{pc === null ? '…' : pct(pc)}% difahami · {S.ayat} ayat</span>
          <button class={'pill' + (showTr ? ' on' : '')} style={{ height: '32px' }} onClick={() => save({ showTr: !showTr })} aria-pressed={showTr}>Terjemahan</button>
        </div>
        <Bar value={pc || 0} />
      </div>
      {!ayat ? <div class="muted center" style={{ padding: '30px' }}>Memuat…</div> : (
        <div class="reader" onClick={onTap}>
          {n !== 1 && n !== 9 && <p class="basmala ar" lang="ar">{BASMALA}</p>}
          {showTr ? ayat.map((ay, i) => (
            <div class="ayah" id={'a' + (i + 1)} key={i}>
              <p class="ar mushaf" lang="ar">{words(ay, i)}<span class="end">{arNum(i + 1)}</span></p>
              <div class="tr" lang="ms"><b>{i + 1}.</b> {ay[1]}</div>
            </div>
          )) : (
            <p class="ar mushaf flow" lang="ar">
              {ayat.map((ay, i) => <span id={'a' + (i + 1)} key={i}>{words(ay, i)}<span class="end">{arNum(i + 1)}</span>{' '}</span>)}
            </p>
          )}
        </div>
      )}
      {sel && ayat && <WordSheet s={n} a={sel.a} word={ayat[sel.a][0][sel.w]} cards={wordCards(ayat[sel.a][2]?.[sel.w])} tr={ayat[sel.a][1]} onClose={() => setSel(null)} />}
    </div>
  );
}

function WordSheet({ s, a, word, cards, tr, onClose }: { s: number; a: number; word: string; cards: Card[]; tr: string; onClose: () => void }) {
  const known = state.value.known;
  const toggle = (c: Card) => { const on = !known[c.id]; setKnown(c.id, on); toast(on ? 'Ditanda faham' : 'Tanda faham dibuang'); };
  return (
    <div class="sheet-bg" onClick={onClose}>
      <div class="sheet stack" onClick={(e) => e.stopPropagation()}>
        <div class="row">
          <span class="muted grow" style={{ fontSize: '13px', fontWeight: 700 }}>{surahName(s).ms} {s}:{a + 1}</span>
          <span class="ar" lang="ar" style={{ fontSize: '40px', lineHeight: 1.6 }}>{word}</span>
        </div>
        {!cards.length && <div class="muted">Tiada data perkataan.</div>}
        {cards.map((c) => { const k = !!known[c.id]; return (
          <div class="wordrow" key={c.id}>
            <a class="grow row" href={`#/kad/${c.id}`} style={{ gap: '12px', minWidth: 0 }}>
              <span class="ar" lang="ar">{c.lemma}</span>
              <div class="grow" style={{ minWidth: 0 }}><div class="t">{c.meaning || '—'}</div><div class="s">{fmt(c.freq)}× dalam Quran · lihat kad ›</div></div>
            </a>
            <button class={'round' + (k ? ' accent' : '')} onClick={() => toggle(c)} aria-label={k ? 'Nyahtanda faham' : 'Tanda faham'}>{k ? <IconCheck /> : <span style={{ fontSize: '12px', fontWeight: 800 }}>Faham</span>}</button>
          </div>
        ); })}
        {tr && <div class="muted" style={{ fontSize: '13px', lineHeight: 1.5 }}>{tr}</div>}
        {cards.some((c) => known[c.id]) && cards.some((c) => !known[c.id]) ? <div class="muted" style={{ fontSize: '12px' }}>Perkataan ini separuh difahami: sebahagian unsurnya belum difahami.</div> : null}
      </div>
    </div>
  );
}
