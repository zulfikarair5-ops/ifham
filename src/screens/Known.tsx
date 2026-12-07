import { useState } from 'preact/hooks';
import { idx, arNorm, isArabic, type CatId } from '../data';
import { state, setKnown, knownCount } from '../store';
import { fmt } from '../logic';
import { back, toast, TopBar, IconSearch, IconUndo } from '../ui';

export function KnownList() {
  const ix = idx();
  const known = state.value.known;
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<CatId | ''>('');
  const [sort, setSort] = useState<'new' | 'freq'>('new');
  const [limit, setLimit] = useState(150);
  let list = ix.cards.filter((c) => known[c.id] && (!cat || c.cat === cat));
  const t = q.trim();
  if (t) {
    if (isArabic(t)) { const n = arNorm(t); list = list.filter((c) => arNorm(c.lemma).includes(n) || c.root.replace(/ /g, '') === n); }
    else { const l = t.toLowerCase(); list = list.filter((c) => c.meaning.toLowerCase().includes(l)); }
  }
  list.sort(sort === 'new' ? (a, b) => known[b.id] - known[a.id] : (a, b) => b.freq - a.freq);
  const unmark = (id: string) => { setKnown(id, false); toast('Tanda faham dibuang'); };
  return (
    <div class="stack">
      <TopBar title={`Sudah faham · ${fmt(knownCount.value)}`} onBack={() => back('/')} />
      <label class="search"><IconSearch /><input placeholder="Cari perkataan, akar atau makna" value={q} onInput={(e) => { setQ((e.target as HTMLInputElement).value); setLimit(150); }} /></label>
      <div class="chips scroll">
        <button class={'pill' + (!cat ? ' on' : '')} onClick={() => setCat('')}>Semua</button>
        {ix.cats.map((c) => <button key={c.id} class={'pill' + (cat === c.id ? ' on' : '')} onClick={() => setCat(c.id)}>{c.ms}</button>)}
      </div>
      <div class="row">
        <div class="seg">
          <button class={sort === 'new' ? 'on' : ''} onClick={() => setSort('new')}>Terbaru</button>
          <button class={sort === 'freq' ? 'on' : ''} onClick={() => setSort('freq')}>Kekerapan</button>
        </div>
        <span class="muted grow" style={{ textAlign: 'right', fontSize: '13px', fontWeight: 600 }}>{fmt(list.length)} perkataan</span>
      </div>
      <div class="stack" style={{ gap: '8px' }}>
        {!list.length && <div class="muted center" style={{ padding: '24px' }}>{knownCount.value ? 'Tiada padanan.' : 'Belum ada perkataan yang ditanda faham.'}</div>}
        {list.slice(0, limit).map((c) => (
          <div class="groupitem" key={c.id}>
            <a class="row grow" href={`#/kad/${c.id}`} style={{ gap: '14px', minWidth: 0 }}>
              <span class="ar" lang="ar">{c.lemma}</span>
              <div class="grow" style={{ minWidth: 0 }}><div class="t">{c.meaning || '—'}</div><div class="s">{c.root ? <bdi lang="ar">{c.root}</bdi> : 'tiada akar'} · {fmt(c.freq)}×</div></div>
            </a>
            <button class="round" style={{ width: '40px', height: '40px' }} onClick={() => unmark(c.id)} aria-label="Nyahtanda faham"><IconUndo size={18} /></button>
          </div>
        ))}
      </div>
      {list.length > limit && <button class="btn btn-dark btn-sm" onClick={() => setLimit(limit + 150)}>Lagi ({fmt(list.length - limit)})</button>}
    </div>
  );
}
