import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { idx, groupCards, groupsInOrder, arNorm, isArabic, type CatId } from '../data';
import { state, save } from '../store';
import { fmt, currentCard } from '../logic';
import { go, Ring, IconSearch, IconArrow, toast } from '../ui';

export function Roots() {
  const ix = idx();
  const s = state.value;
  const [q, setQ] = useState('');
  const [onlyTodo, setOnlyTodo] = useState(false);
  const [limit, setLimit] = useState(60);
  const sentinel = useRef<HTMLDivElement>(null);

  const toggleCat = (id: CatId) => {
    const on = s.cats.includes(id);
    if (on && s.cats.length === 1) return toast('Sekurang-kurangnya satu kategori');
    save({ cats: on ? s.cats.filter((c) => c !== id) : [...s.cats, id] });
  };

  const groups = useMemo(() => {
    return groupsInOrder().map((g) => {
      const cards = groupCards(g).filter((c) => s.cats.includes(c.cat));
      const known = cards.filter((c) => s.known[c.id]).length;
      return { g, cards, known };
    }).filter((x) => x.cards.length && (!onlyTodo || x.known < x.cards.length));
  }, [s.cats, s.known, onlyTodo]);

  const results = useMemo(() => {
    const t = q.trim(); if (!t) return null;
    if (isArabic(t)) { const n = arNorm(t); return ix.cards.filter((c) => arNorm(c.lemma).includes(n) || c.root.replace(/ /g, '') === n).slice(0, 80); }
    const l = t.toLowerCase(); return ix.cards.filter((c) => c.meaning.toLowerCase().includes(l)).slice(0, 80);
  }, [q]);

  useEffect(() => {
    const el = sentinel.current; if (!el) return;
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) setLimit((n) => n + 60); }, { rootMargin: '600px' });
    io.observe(el); return () => io.disconnect();
  }, [results]);

  const next = currentCard();
  return (
    <div class="stack">
      <div class="topbar"><div class="title" style={{ fontSize: '30px' }}>Belajar</div></div>
      {next && (
        <button class="btn btn-accent" onClick={() => go(`/kad/${next.id}?s=1`)}>
          <span>Sambung · <span class="ar" lang="ar" style={{ fontSize: '24px' }}>{next.lemma}</span></span>
          <span class="arrow"><IconArrow /></span>
        </button>
      )}
      <div class="label" style={{ marginTop: '8px' }}>Kategori dipelajari</div>
      <div class="chips scroll">
        {ix.cats.map((c) => { const on = s.cats.includes(c.id); return (
          <button key={c.id} class={'pill' + (on ? ' on' : '')} onClick={() => toggleCat(c.id)} aria-pressed={on}>{c.ms}</button>
        ); })}
      </div>
      <label class="search"><IconSearch /><input placeholder="Cari: عَلِمَ, ع ل م atau 'mengetahui'" value={q} onInput={(e) => { setQ((e.target as HTMLInputElement).value); setLimit(60); }} /></label>

      {results ? (
        <div class="stack" style={{ gap: '8px' }}>
          {!results.length && <div class="muted center" style={{ padding: '24px' }}>Tiada padanan.</div>}
          {results.map((c) => (
            <a class="groupitem" href={`#/kad/${c.id}`} key={c.id}>
              <span class="ar" lang="ar">{c.lemma}</span>
              <div class="grow"><div class="t">{c.meaning || '—'}</div><div class="s">Kad {fmt(c.order)} · {c.root ? <bdi lang="ar">{c.root}</bdi> : 'tiada akar'} · {fmt(c.freq)}×</div></div>
              {s.known[c.id] && <span class="tag known">faham</span>}
            </a>
          ))}
        </div>
      ) : (
        <>
          <div class="row">
            <div class="seg">
              <button class={!onlyTodo ? 'on' : ''} onClick={() => setOnlyTodo(false)}>Semua</button>
              <button class={onlyTodo ? 'on' : ''} onClick={() => setOnlyTodo(true)}>Belum faham</button>
            </div>
            <span class="muted grow" style={{ textAlign: 'right', fontSize: '13px', fontWeight: 600 }}>{fmt(groups.length)} kumpulan</span>
          </div>
          <div class="stack" style={{ gap: '8px' }}>
            {groups.slice(0, limit).map(({ g, cards, known }) => {
              const first = cards.find((c) => !s.known[c.id]) || cards[0];
              const head = cards[0];
              return (
                <a class="groupitem" href={`#/kad/${first.id}`} key={g}>
                  <span class="ar" lang="ar">{head.root ? head.root.replace(/ /g, '') : head.lemma}</span>
                  <div class="grow">
                    <div class="t">{head.meaning || '—'}</div>
                    <div class="s">{head.root ? `${cards.length} perkataan` : 'tiada akar'} · {fmt(cards.reduce((n, c) => n + c.freq, 0))}× · <span class="ar" lang="ar" style={{ fontSize: '15px' }}>{cards.slice(0, 3).map((c) => c.lemma).join('، ')}</span></div>
                  </div>
                  <div style={{ position: 'relative' }}>
                    <Ring value={known / cards.length} />
                    <span style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: '11px', fontWeight: 800 }}>{known}/{cards.length}</span>
                  </div>
                </a>
              );
            })}
          </div>
          <div ref={sentinel} style={{ height: '1px' }} />
        </>
      )}
    </div>
  );
}
