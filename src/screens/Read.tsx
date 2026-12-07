import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { loadSurah, surahList, surahName, byOrder, pageList, pageOf, juzOf, loadMushafPage, type Ayah, type Card, type MLine } from '../data';
import { state, save, setKnown } from '../store';
import { portionCoverage, fmt, pct } from '../logic';
import { Words } from './Words';
import { back, go, route, toast, Bar, LargeTitle, Seg, Sheet, Skeleton, IconCheck, IconChevron, IconBack, IconArrow } from '../ui';

/** 1:1 word glyphs (without the ayah-end marker) in the QPC V1 page 1 font */
const QPC_BASMALA = '\uFB51 \uFB52 \uFB53 \uFB54';
const BASMALA = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ';
const arNum = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);
const wordCards = (code: string | undefined): Card[] => (code ? code.split('.').filter(Boolean).map((o) => byOrder(+o)).filter(Boolean) : []);
const status = (cards: Card[], known: Record<string, number>) => {
  if (!cards.length) return '';
  const k = cards.filter((c) => known[c.id]).length;
  return k === cards.length ? ' k' : k ? ' p' : '';
};

export function ReadList() {
  const tab = route.value.includes('t=faham') ? 'faham' : 'surah';
  const lp = state.value.lastPage;
  const lastS = lp ? (pageList()[lp - 1] || [0])[0] : state.value.lastRead;
  return (
    <div class="stack">
      <LargeTitle title="Baca" />
      <Seg label="Paparan" value={tab} onChange={(t) => go(t === 'surah' ? '/baca' : '/baca?t=faham', true)} options={[['surah', 'Surah'], ['faham', 'Perkataan difahami']]} />
      {tab === 'faham' ? <Words /> : <>
      {lastS > 0 && (
        <a class="panel row" href={lp ? `#/baca/${pageList()[lp - 1][0]}?a=${pageList()[lp - 1][1]}` : `#/baca/${lastS}`}>
          <div class="grow"><div class="foot muted">Sambung bacaan</div><div class="headline">{surahName(lastS).ms}{lp ? ` · muka surat ${lp}` : ''}</div></div>
          <span class="ar title-ar" lang="ar">{surahName(lastS).ar}</span>
          <span class="chev"><IconChevron /></span>
        </a>
      )}
      <div class="section">114 surah</div>
      <SurahRows pc={null} plain />
      </>}
    </div>
  );
}

/** 114 surah rows with understood-word coverage */
export function SurahRows({ pc, plain }: { pc: { surah: number[] } | null; plain?: boolean }) {
  return (
    <div class="group">
      {surahList().map((s) => { const p = pc ? pc.surah[s.n] : 0; return (
        <a class="lrow surah" href={plain ? `#/baca/${s.n}` : `#/baca/surah/${s.n}`} key={s.n}>
          <span class="no">{s.n}</span>
          <div class="grow">
            <div class="row" style={{ gap: '8px' }}><span class="t grow">{s.ms}</span><span class="ar" lang="ar">{s.ar}</span></div>
            {plain ? <div class="s">{s.ayat} ayat · muka surat {pageOf(s.n, 1)}</div> : <div class="minibar"><Bar value={p} /></div>}
          </div>
          {!plain && <span class="p">{pc ? pct(p) + '%' : ''}</span>}
        </a>
      ); })}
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
      {sel && ayat[sel.s] && (() => { const ay = ayat[sel.s][sel.a]; if (!ay || !ay[0][sel.w]) return null; return <WordSheet s={sel.s} a={sel.a} word={ay[0][sel.w]} cards={wordCards(ay[2]?.[sel.w])} tr={ay[1]} onClose={() => setSel(null)} />; })()}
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
  const [lines, setLines] = useState<MLine[] | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  // the basmala line uses page 1's QPC glyphs so it matches the size of the mushaf text
  useEffect(() => { let live = true; loadMushafPage(p).then((l) => (l.some((x) => x[0] === 'b') ? loadMushafPage(1).then(() => l) : l)).then((l) => live && setLines(l)); return () => { live = false; }; }, [p]);
  // size the page like print: widest line fills the width, 15 lines fill the height
  useLayoutEffect(() => {
    const el = ref.current; if (!el || !lines) return;
    const fit = () => {
      el.style.fontSize = '100px';
      const rows = [...el.querySelectorAll<HTMLElement>('.mline.t')];
      for (const r of rows) r.style.justifyContent = 'flex-start';
      const nats = rows.map((r) => r.scrollWidth); const wide = Math.max(1, ...nats);
      const W = el.clientWidth - 4, H = el.clientHeight;
      const byW = (W / wide) * 100, byH = H / (lines.length * 1.62);
      const fs = Math.min(byW, byH);
      el.style.fontSize = fs.toFixed(2) + 'px';
      rows.forEach((r, k) => { r.style.justifyContent = p <= 2 || nats[k] < wide * 0.75 ? 'center' : 'space-between'; });
    };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect();
  }, [lines]);
  if (!lines) return <div class="mtext"><Skeleton rows={6} /></div>;
  const stat = (s: number, a: number, w: number) => { const ay = ayat[s]?.[a - 1]; return ay ? status(wordCards(ay[2]?.[w - 1]), known) : ''; };
  return (
    <div class={'mtext qpc' + (p <= 2 ? ' opening' : '')} ref={ref} style={{ fontFamily: `qpc${p}` }}>
      {lines.map((l, i) => l[0] === 'h' ? (
        <SurahHead s={l[1]} key={i} />
      ) : l[0] === 'b' ? (
        <div class="mline basm" key={i} aria-label={BASMALA}><span class="qbasm" lang="ar">{QPC_BASMALA}</span></div>
      ) : (
        <div class="mline t" key={i} dir="rtl">
          {l[1].map(([s, a, w, g]) => <span class={'w' + stat(s, a, w)} data-s={s} data-a={a - 1} data-w={w - 1} key={s + ':' + a + ':' + w}>{g}</span>)}
        </div>
      ))}
    </div>
  );
}

/** Surah title band like the printed Madinah mushaf: ornamental frame + calligraphic name (sura_names font). */
const CAP = (
  <svg class="sh-cap" viewBox="0 0 64 40" aria-hidden="true">
    <path class="sh-fill" d="M0 5H32C40 5 42 11 48 11C56 11 62 15 62 20C62 25 56 29 48 29C42 29 40 35 32 35H0Z" />
    <path d="M0 5H32C40 5 42 11 48 11C56 11 62 15 62 20C62 25 56 29 48 29C42 29 40 35 32 35H0" />
    <path class="sh-in" d="M0 9H31C37 9 39 15 47 15C51 15 53 17 53 20C53 23 51 25 47 25C39 25 37 31 31 31H0" />
    <path class="sh-star" d="M26 11L28.6 16.2L34.4 15.6L30.8 20L34.4 24.4L28.6 23.8L26 29L23.4 23.8L17.6 24.4L21.2 20L17.6 15.6L23.4 16.2Z" />
    <circle class="sh-dot" cx="26" cy="20" r="2.2" />
  </svg>
);
function SurahHead({ s }: { s: number }) {
  return (
    <div class="mline surah-head" aria-label={'Surah ' + surahName(s).ms}>
      <div class="sh-frame">
        <span class="sh-end r">{CAP}</span>
        <svg class="sh-mid" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
          <rect class="sh-fill" x="0" y="5" width="100" height="30" />
          <path d="M0 5H100M0 35H100" /><path class="sh-in" d="M0 9H100M0 31H100" />
        </svg>
        <span class="sh-end l">{CAP}</span>
        <span class="sh-name" lang="ar" translate={false}>{String(s).padStart(3, '0') + ' surah'}</span>
      </div>
    </div>
  );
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
