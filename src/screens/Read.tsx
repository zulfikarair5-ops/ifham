import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { loadSurah, surahList, surahName, byOrder, pageList, pageOf, juzOf, type Ayah, type Card } from '../data';
import { state, save, setKnown } from '../store';
import { portionCoverage, fmt, pct } from '../logic';
import { back, route, toast, Bar, LargeTitle, Sheet, Skeleton, IconCheck, IconChevron, IconBack, IconArrow } from '../ui';

const BASMALA = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ';
const arNum = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);
const wordCards = (code: string | undefined): Card[] => (code ? code.split('.').filter(Boolean).map((o) => byOrder(+o)).filter(Boolean) : []);
const status = (cards: Card[], known: Record<string, number>) => {
  if (!cards.length) return '';
  const k = cards.filter((c) => known[c.id]).length;
  return k === cards.length ? ' k' : k ? ' p' : '';
};

export function ReadList() {
  const [pc, setPc] = useState<{ surah: number[] } | null>(null);
  useEffect(() => { portionCoverage().then(setPc); }, [state.value.known]);
  const lp = state.value.lastPage;
  const lastS = lp ? (pageList()[lp - 1] || [0])[0] : state.value.lastRead;
  return (
    <div class="stack">
      <LargeTitle title="Baca" />
      {lastS > 0 && (
        <a class="panel row" href={lp ? `#/baca/${pageList()[lp - 1][0]}?a=${pageList()[lp - 1][1]}` : `#/baca/${lastS}`}>
          <div class="grow"><div class="foot muted">Sambung bacaan</div><div class="headline">{surahName(lastS).ms}{lp ? ` · muka surat ${lp}` : ''}</div></div>
          <span class="ar title-ar" lang="ar">{surahName(lastS).ar}</span>
          <span class="chev"><IconChevron /></span>
        </a>
      )}
      <div class="section">114 surah</div>
      <div class="group">
        {surahList().map((s) => { const p = pc ? pc.surah[s.n] : 0; return (
          <a class="lrow surah" href={`#/baca/surah/${s.n}`} key={s.n}>
            <span class="no">{s.n}</span>
            <div class="grow">
              <div class="row" style={{ gap: '8px' }}><span class="t grow">{s.ms}</span><span class="ar" lang="ar">{s.ar}</span></div>
              <div class="minibar"><Bar value={p} /></div>
            </div>
            <span class="p">{pc ? pct(p) + '%' : ''}</span>
          </a>
        ); })}
      </div>
    </div>
  );
}

const PAGES = 604;

/** Mushaf mode: Madinah pages, swipe sideways like a printed mushaf (next page to the left). */
export function Reader({ n }: { n: number }) {
  const startA = +(route.value.match(/[?&]a=(\d+)/)?.[1] || 1);
  const startPage = pageOf(n, startA);
  const [page, setPage] = useState(startPage);
  const [sel, setSel] = useState<{ s: number; a: number; w: number } | null>(null);
  const [ayat, setAyat] = useState<Record<number, Ayah[]>>({});
  const strip = useRef<HTMLDivElement>(null);
  const known = state.value.known;

  // go to the starting page without animation
  useLayoutEffect(() => { const el = strip.current; if (el) el.scrollLeft = -(startPage - 1) * el.clientWidth; }, [n]);
  // load surahs needed for the visible pages (current ±1)
  useEffect(() => {
    const need = new Set<number>();
    for (let p = Math.max(1, page - 1); p <= Math.min(PAGES, page + 1); p++) for (const [s] of pageAyat(p)) need.add(s);
    need.forEach((s) => { if (!ayat[s]) loadSurah(s).then((a) => setAyat((x) => ({ ...x, [s]: a }))); });
    const [s0] = pageList()[page - 1] || [n];
    save({ lastPage: page, lastRead: s0 });
  }, [page]);

  const onScroll = () => { const el = strip.current; if (!el) return; const p = Math.round(Math.abs(el.scrollLeft) / el.clientWidth) + 1; if (p !== page) setPage(p); };
  const goPage = (p: number) => { const el = strip.current; if (el && p >= 1 && p <= PAGES) el.scrollTo({ left: -(p - 1) * el.clientWidth, behavior: 'smooth' }); };
  const onTap = (e: MouseEvent) => {
    const t = (e.target as HTMLElement).closest('[data-w]') as HTMLElement | null;
    if (t) setSel({ s: +t.dataset.s!, a: +t.dataset.a!, w: +t.dataset.w! });
  };
  const [s0, a0] = pageList()[page - 1] || [n, 1];
  const S = surahName(s0);

  return (
    <div class="mushaf-screen">
      <div class="topbar mushaf-top">
        <button class="round" onClick={() => back('/baca')} aria-label="Kembali"><IconBack /></button>
        <div class="grow"><div class="title">{S.ms}</div><div class="foot muted">Juz {juzOf(s0, a0)} · Muka surat {page}</div></div>
        <span class="ar title-ar" lang="ar">{S.ar}</span>
      </div>
      <div class="mushaf-strip" dir="rtl" ref={strip} onScroll={onScroll} onClick={onTap}>
        {Array.from({ length: PAGES }, (_, i) => (
          <section class="mpage" key={i} aria-label={`Muka surat ${i + 1}`}>
            {Math.abs(i + 1 - page) <= 1 ? <Page p={i + 1} ayat={ayat} known={known} /> : null}
          </section>
        ))}
      </div>
      <div class="mushaf-foot">
        <button class="round" onClick={() => goPage(page + 1)} disabled={page >= PAGES} aria-label="Muka surat seterusnya"><IconBack /></button>
        <span class="foot muted b">{page} / {PAGES}</span>
        <button class="round" onClick={() => goPage(page - 1)} disabled={page <= 1} aria-label="Muka surat sebelumnya"><IconArrow /></button>
      </div>
      {sel && ayat[sel.s] && (() => { const ay = ayat[sel.s][sel.a]; return <WordSheet s={sel.s} a={sel.a} word={ay[0][sel.w]} cards={wordCards(ay[2]?.[sel.w])} tr={ay[1]} onClose={() => setSel(null)} />; })()}
    </div>
  );
}

/** [surah, ayah] pairs on a page */
function pageAyat(p: number): [number, number][] {
  const P = pageList(); const st = P[p - 1]; if (!st) return [];
  const end = P[p] || [115, 1];
  const out: [number, number][] = [];
  let [s, a] = st;
  while (s < end[0] || (s === end[0] && a < end[1])) { out.push([s, a]); if (a >= surahName(s).ayat) { s++; a = 1; if (s > 114) break; } else a++; }
  return out;
}

function Page({ p, ayat, known }: { p: number; ayat: Record<number, Ayah[]>; known: Record<string, number> }) {
  const list = pageAyat(p);
  const ref = useRef<HTMLDivElement>(null);
  const ready = list.every(([s]) => ayat[s]);
  // shrink the type until the page fits the screen, like a printed page
  useLayoutEffect(() => {
    const el = ref.current; if (!el || !ready) return;
    const max = 26 * state.value.arabicScale, min = 14;
    let f = max; el.style.fontSize = f + 'px';
    while (el.scrollHeight > el.clientHeight + 1 && f > min) { f -= 1; el.style.fontSize = f + 'px'; }
  }, [ready, p, state.value.arabicScale]);
  if (!ready) return <div class="mtext"><Skeleton rows={6} /></div>;
  const blocks: any[] = []; let run: any[] = [];
  const flush = () => { if (run.length) { blocks.push(<p class="ar mflow" lang="ar" key={'r' + blocks.length}>{run}</p>); run = []; } };
  for (const [s, a] of list) {
    const ay = ayat[s][a - 1];
    if (a === 1) {
      flush();
      blocks.push(<div class="surah-head" key={'h' + s}><span class="ar" lang="ar">سُورَةُ {surahName(s).ar}</span></div>);
      if (s !== 1 && s !== 9) blocks.push(<p class="basmala ar" lang="ar" key={'b' + s}>{BASMALA}</p>);
    }
    run.push(<span key={s + ':' + a}>{ay[0].map((word, wi) => <><span class={'w' + status(wordCards(ay[2]?.[wi]), known)} data-s={s} data-a={a - 1} data-w={wi}>{word}</span>{' '}</>)}<span class="end">{arNum(a)}</span>{' '}</span>);
  }
  flush();
  return <div class="mtext" ref={ref}>{blocks}</div>;
}

function WordSheet({ s, a, word, cards, tr, onClose }: { s: number; a: number; word: string; cards: Card[]; tr: string; onClose: () => void }) {
  const known = state.value.known;
  const toggle = (c: Card) => { const on = !known[c.id]; setKnown(c.id, on); toast(on ? 'Difahami ✓' : 'Dibuang dari senarai faham', { label: 'Undur', run: () => setKnown(c.id, !on) }); };
  return (
    <Sheet onClose={onClose} label="Makna perkataan">
        <div class="row">
          <span class="foot b muted grow">{surahName(s).ms} {s}:{a + 1}</span>
          <span class="ar" lang="ar" style={{ fontSize: '40px', lineHeight: 1.6 }}>{word}</span>
        </div>
        {!cards.length && <div class="muted">Tiada data untuk perkataan ini.</div>}
        {cards.map((c) => { const k = !!known[c.id]; return (
          <div class="wordrow" key={c.id}>
            <a class="grow row" href={`#/kad/${c.id}`} style={{ gap: '12px', minWidth: 0 }}>
              <span class="ar" lang="ar">{c.lemma}</span>
              <div class="grow" style={{ minWidth: 0 }}><div class="t">{c.meaning || '—'}</div><div class="s">muncul {fmt(c.freq)} kali · lihat kad</div></div>
            </a>
            <button class={'round' + (k ? ' accent' : '')} onClick={() => toggle(c)} aria-label={k ? 'Nyahtanda faham' : 'Tanda faham'}>{k ? <IconCheck /> : <span class="foot b">Faham</span>}</button>
          </div>
        ); })}
        {tr && <div class="foot muted" style={{ lineHeight: 1.5 }}>{tr}</div>}
        {cards.some((c) => known[c.id]) && cards.some((c) => !known[c.id]) ? <div class="foot muted">Perkataan ini separuh difahami: sebahagian unsurnya belum difahami.</div> : null}
    </Sheet>
  );
}
