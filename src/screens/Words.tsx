import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { signal } from '@preact/signals';
import { idx, groupCards, groupsInOrder, arNorm, isArabic, type CatId, type Card } from '../data';
import { state, setKnown } from '../store';
import { fmt } from '../logic';
import { route, go, toast, Ring, LargeTitle, Seg, Sheet, Empty, IconSearch, IconFilter, IconCheck, IconX, IconChevron } from '../ui';

type Tab = 'akar' | 'belum' | 'faham';
// view state survives navigating to a card and back
const view = signal<{ q: string; cats: CatId[] | null; sort: 'new' | 'freq'; limit: number }>({ q: '', cats: null, sort: 'new', limit: 80 });

export function Words() {
  const ix = idx();
  const s = state.value;
  const tab: Tab = (route.value.match(/[?&]t=(\w+)/)?.[1] as Tab) || 'akar';
  const v = view.value;
  const set = (p: Partial<typeof v>) => (view.value = { ...view.value, ...p });
  const [filter, setFilter] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const cats = v.cats || ix.cats.map((c) => c.id);
  const inCat = (c: Card) => cats.includes(c.cat);
  const setTab = (t: Tab) => { go(`/perkataan${t === 'akar' ? '' : '?t=' + t}`, true); set({ limit: 80 }); };

  const matches = useMemo(() => {
    const t = v.q.trim(); if (!t) return null;
    if (isArabic(t)) { const n = arNorm(t); return (c: Card) => arNorm(c.lemma).includes(n) || c.root.replace(/ /g, '') === n; }
    const l = t.toLowerCase(); return (c: Card) => c.meaning.toLowerCase().includes(l);
  }, [v.q]);

  const groups = useMemo(() => {
    if (tab !== 'akar' || matches) return [];
    return groupsInOrder().map((g) => {
      const cards = groupCards(g).filter(inCat);
      return { g, cards, known: cards.filter((c) => s.known[c.id]).length };
    }).filter((x) => x.cards.length);
  }, [tab, matches, s.known, v.cats]);

  const flat = useMemo(() => {
    if (tab === 'akar' && !matches) return [];
    let l = ix.cards.filter((c) => inCat(c) && (!matches || matches(c)));
    if (tab === 'belum') l = l.filter((c) => !s.known[c.id]);
    if (tab === 'faham') { l = l.filter((c) => s.known[c.id]); l.sort(v.sort === 'new' ? (a, b) => s.known[b.id] - s.known[a.id] : (a, b) => b.freq - a.freq); }
    return l;
  }, [tab, matches, s.known, v.cats, v.sort]);

  useEffect(() => {
    const el = sentinel.current; if (!el) return;
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) set({ limit: view.value.limit + 80 }); }, { rootMargin: '800px' });
    io.observe(el); return () => io.disconnect();
  }, [tab, matches]);

  const filtered = v.cats && v.cats.length < ix.cats.length;
  const count = tab === 'akar' && !matches ? groups.length : flat.length;
  const unit = tab === 'akar' && !matches ? 'akar' : 'perkataan';

  return (
    <div class="stack">
      <LargeTitle title="Perkataan" right={
        <button class={'round' + (filtered ? ' accent' : '')} onClick={() => setFilter(true)} aria-label={filtered ? 'Penapis jenis kata (aktif)' : 'Penapis jenis kata'}><IconFilter /></button>
      } />
      <label class="search">
        <IconSearch />
        <input type="search" enterkeyhint="search" placeholder="Cari makna, perkataan atau akar" value={v.q} onInput={(e) => set({ q: (e.target as HTMLInputElement).value, limit: 80 })} aria-label="Cari perkataan" />
        {v.q && <button class="clear" onClick={() => set({ q: '' })} aria-label="Kosongkan carian"><IconX size={16} /></button>}
      </label>
      <Seg label="Paparan" value={tab} onChange={setTab} options={[['akar', 'Ikut akar'], ['belum', 'Belum'], ['faham', `Sudah faham`]]} />
      <div class="row foot muted" style={{ padding: '0 4px' }}>
        <span class="grow">{fmt(count)} {unit}{filtered ? ' · ditapis' : ''}</span>
        {tab === 'faham' && (
          <button class="linkbtn" onClick={() => set({ sort: v.sort === 'new' ? 'freq' : 'new' })}>Susun: {v.sort === 'new' ? 'Terbaru' : 'Kekerapan'}</button>
        )}
      </div>

      {tab === 'akar' && !matches ? (
        <div class="group">
          {groups.slice(0, v.limit).map(({ g, cards, known }) => {
            const first = cards.find((c) => !s.known[c.id]) || cards[0];
            const head = cards[0];
            const all = known === cards.length;
            return (
              <a class="lrow word" href={`#/kad/${first.id}`} key={g}>
                <span class="ar" lang="ar">{head.root ? head.root.replace(/ /g, '') : head.lemma}</span>
                <div class="grow"><div class="t">{head.meaning || '—'}</div><div class="s">{head.root ? `${cards.length} perkataan` : 'tanpa akar'} · muncul {fmt(cards.reduce((n, c) => n + c.freq, 0))} kali</div></div>
                {all ? <span class="okdot" aria-label="Semua difahami"><IconCheck /></span>
                  : cards.length > 1 ? <span class="ringwrap" aria-label={`${known} daripada ${cards.length} difahami`}><Ring value={known / cards.length} size={36} /><span>{known}/{cards.length}</span></span>
                  : <span class="todo" aria-label="Belum difahami" />}
              </a>
            );
          })}
        </div>
      ) : (
        <div class="group">
          {!flat.length && (
            <Empty title={matches ? 'Tiada padanan' : tab === 'faham' ? 'Belum ada perkataan difahami' : 'Semua sudah difahami'}>
              {matches ? 'Cuba ejaan lain, atau cari dengan tulisan Arab.' : tab === 'faham' ? 'Tekan Faham pada kad untuk mula mengumpul.' : null}
            </Empty>
          )}
          {flat.slice(0, v.limit).map((c) => {
            const k = !!s.known[c.id];
            return (
              <div class="lrow word" key={c.id}>
                <a class="row grow" href={`#/kad/${c.id}`} style={{ minWidth: 0 }}>
                  <span class="ar" lang="ar">{c.lemma}</span>
                  <div class="grow"><div class="t">{c.meaning || '—'}</div><div class="s">{c.root ? <bdi lang="ar">{c.root}</bdi> : 'tanpa akar'} · muncul {fmt(c.freq)} kali</div></div>
                </a>
                {tab === 'faham' ? (
                  <button class="okdot btnhit" onClick={() => { setKnown(c.id, false); toast('Dibuang dari senarai faham', { label: 'Undur', run: () => setKnown(c.id, true) }); }} aria-label={`Buang tanda faham: ${c.meaning}`}><IconCheck /></button>
                ) : k ? <span class="okdot" aria-label="Difahami"><IconCheck /></span> : <span class="chev"><IconChevron /></span>}
              </div>
            );
          })}
        </div>
      )}
      <div ref={sentinel} style={{ height: '1px' }} />

      {filter && (
        <Sheet onClose={() => setFilter(false)} label="Penapis">
          <div class="title3">Tapis ikut jenis kata</div>
          <div class="foot muted">Hanya menapis senarai ini. Untuk menukar jenis perkataan dalam giliran kad, pergi ke Tetapan.</div>
          <div class="group">
            {ix.cats.map((c) => { const on = cats.includes(c.id); return (
              <button class="lrow" key={c.id} onClick={() => { const next = on ? cats.filter((x) => x !== c.id) : [...cats, c.id]; if (!next.length) return toast('Pilih sekurang-kurangnya satu'); set({ cats: next.length === ix.cats.length ? null : next, limit: 80 }); }} role="checkbox" aria-checked={on}>
                <span class="grow t">{c.ms}</span>
                <span class={'check' + (on ? ' on' : '')}>{on && <IconCheck />}</span>
              </button>
            ); })}
          </div>
          <button class="btn btn-accent btn-sm center-btn" onClick={() => setFilter(false)}>Siap</button>
        </Sheet>
      )}
    </div>
  );
}
