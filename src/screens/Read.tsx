import { useEffect, useState } from 'preact/hooks';
import { signal } from '@preact/signals';
import { loadSurah, surahList, surahName, byOrder, juzList, type Ayah, type Card } from '../data';
import { state, save, setKnown } from '../store';
import { portionCoverage, fmt, pct } from '../logic';
import { go, back, route, toast, Bar, TopBar, LargeTitle, Seg, Sheet, Skeleton, IconCheck, IconChevron } from '../ui';

const listMode = signal<'surah' | 'juz'>('surah');

const BASMALA = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ';
const arNum = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);
const wordCards = (code: string | undefined): Card[] => (code ? code.split('.').filter(Boolean).map((o) => byOrder(+o)).filter(Boolean) : []);
const status = (cards: Card[], known: Record<string, number>) => {
  if (!cards.length) return '';
  const k = cards.filter((c) => known[c.id]).length;
  return k === cards.length ? ' k' : k ? ' p' : '';
};

export function ReadList() {
  const [pc, setPc] = useState<{ surah: number[]; juz: number[] } | null>(null);
  useEffect(() => { portionCoverage().then(setPc); }, [state.value.known]);
  const last = state.value.lastRead;
  const mode = listMode.value;
  const juz = juzList();
  return (
    <div class="stack">
      <LargeTitle title="Baca" />
      {last > 0 && (
        <a class="panel row" href={`#/baca/${last}`}>
          <div class="grow"><div class="foot muted">Sambung bacaan</div><div class="headline">{surahName(last).ms}</div></div>
          <span class="ar title-ar" lang="ar">{surahName(last).ar}</span>
          <span class="chev"><IconChevron /></span>
        </a>
      )}
      <Seg label="Senarai" value={mode} onChange={(v) => (listMode.value = v)} options={[['surah', 'Surah'], ['juz', 'Juzuk']]} />
      <div class="group">
        {mode === 'surah' ? surahList().map((s) => { const p = pc ? pc.surah[s.n] : 0; return (
          <a class="lrow surah" href={`#/baca/surah/${s.n}`} key={s.n}>
            <span class="no">{s.n}</span>
            <div class="grow">
              <div class="row" style={{ gap: '8px' }}><span class="t grow">{s.ms}</span><span class="ar" lang="ar">{s.ar}</span></div>
              <div class="minibar"><Bar value={p} /></div>
            </div>
            <span class="p">{pc ? pct(p) + '%' : ''}</span>
          </a>
        ); }) : Array.from({ length: 30 }, (_, i) => { const p = pc ? pc.juz[i + 1] : 0; const st = juz[i]; return (
          <a class="lrow surah" href={`#/baca/juz/${i + 1}`} key={i}>
            <span class="no">{i + 1}</span>
            <div class="grow">
              <div class="row" style={{ gap: '8px' }}><span class="t grow">Juz {i + 1}</span><span class="s">{st ? `${surahName(st[0]).ms} ${st[0]}:${st[1]}` : ''}</span></div>
              <div class="minibar"><Bar value={p} /></div>
            </div>
            <span class="p">{pc ? pct(p) + '%' : ''}</span>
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
      <TopBar title={S.ms} onBack={() => back('/baca')} right={<span class="ar title-ar" lang="ar">{S.ar}</span>} />
      <div class="panel" style={{ padding: '14px 16px', marginBottom: '12px' }}>
        <div class="row foot b" style={{ marginBottom: '8px' }}>
          <span class="grow">{pc === null ? '…' : pct(pc)}% difahami · {S.ayat} ayat</span>
          <button class={'pill' + (showTr ? ' on' : '')} onClick={() => save({ showTr: !showTr })} aria-pressed={showTr}>Terjemahan</button>
        </div>
        <Bar value={pc || 0} />
        <div class="foot muted" style={{ marginTop: '8px' }}>Perkataan <span class="accent-text b">berwarna</span> sudah anda fahami. Ketik mana-mana perkataan untuk maknanya.</div>
      </div>
      {!ayat ? <Skeleton rows={4} /> : (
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
