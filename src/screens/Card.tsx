import { useEffect, useRef, useState } from 'preact/hooks';
import { card as getCard, groupCards, loadGroup, loadSurah, surahName, idx, type GroupDetail, type LemmaDetail, type Ayah } from '../data';
import { state, save, setKnown, isKnown, setEdit } from '../store';
import { followingCard, precedingCard, focusLabel, fmt, impactPct } from '../logic';
import { go, back, toast, IconArrow, IconBack, IconCheck, IconEdit, IconUndo } from '../ui';

const CAT_MS: Record<string, string> = {};

export function CardScreen({ id, seq }: { id: string; seq: boolean }) {
  const c = getCard(id);
  const [g, setG] = useState<GroupDetail | null>(null);
  const [report, setReport] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number; dx: number; lock?: boolean } | null>(null);

  useEffect(() => {
    if (!c) return;
    loadGroup(c.group).then(setG);
    if (seq) { const f = state.value.focus; if (f) { if (f.cur !== c.order) save({ focus: { ...f, cur: c.order } }); } else if (state.value.cursor !== c.order) save({ cursor: c.order }); }
    // preload the next 3 cards' groups
    let cur = c; for (let i = 0; i < 3; i++) { const n = followingCard(cur); if (!n) break; loadGroup(n.group); cur = n; }
  }, [id]);

  if (!c) return <div><p>Kad tidak dijumpai.</p></div>;
  if (!Object.keys(CAT_MS).length) for (const k of idx().cats) CAT_MS[k.id] = k.ms;
  const d = g?.lemmas.find((l) => l.id === id);
  const known = isKnown(id);

  const goNext = () => { const n = followingCard(c); if (n) go(`/kad/${n.id}?s=1`, true); else { toast(state.value.focus ? 'Semua perkataan di bahagian ini sudah difahami' : 'Tiada kad lagi dalam kategori pilihan'); go('/'); } };
  const goPrev = () => { const p = precedingCard(c); if (p) go(`/kad/${p.id}?s=1`, true); };
  const faham = () => { setKnown(id, true); if (seq) goNext(); else toast('Ditanda faham'); };
  const belum = () => { if (seq) goNext(); else { setKnown(id, false); toast('Tanda faham dibuang'); } };

  // swipe (sequence mode only)
  const onStart = (e: TouchEvent) => { if (!seq) return; const t = e.touches[0]; touch.current = { x: t.clientX, y: t.clientY, dx: 0 }; };
  const onMove = (e: TouchEvent) => {
    const s = touch.current; if (!s) return; const t = e.touches[0]; const dx = t.clientX - s.x, dy = t.clientY - s.y;
    if (s.lock === undefined) s.lock = Math.abs(dx) > Math.abs(dy) + 4; if (!s.lock) return;
    s.dx = dx; if (ref.current) ref.current.style.transform = `translateX(${dx}px) rotate(${dx / 40}deg)`;
  };
  const onEnd = () => {
    const s = touch.current; touch.current = null; const el = ref.current; if (!s || !el) return;
    el.style.transition = 'transform 200ms ease';
    if (s.dx < -70) { el.style.transform = 'translateX(-120%)'; setTimeout(goNext, 160); }
    else if (s.dx > 70 && precedingCard(c)) { el.style.transform = 'translateX(120%)'; setTimeout(goPrev, 160); }
    else el.style.transform = '';
    setTimeout(() => { if (el) el.style.transition = ''; }, 220);
  };

  return (
    <div>
      <div class="topbar">
        <button class="round" onClick={() => (seq ? go('/') : back('/'))} aria-label="Kembali"><IconBack /></button>
        <div class="grow center" style={{ fontWeight: 700, fontSize: '14px' }}>
          {seq && state.value.focus ? <span class="tag known" style={{ marginRight: '6px' }}>{focusLabel(state.value.focus, (n) => surahName(n).ms)}</span> : null}Kad {fmt(c.order)} <span class="muted">· {fmt(c.freq)}×</span>
        </div>
        <button class="round" onClick={() => setReport(true)} aria-label="Betulkan makna"><IconEdit /></button>
      </div>

      <div class="wcard" ref={ref} onTouchStart={onStart} onTouchMove={onMove} onTouchEnd={onEnd}>
        <div class="chips" style={{ justifyContent: 'center' }}>
          <span class="tag">{CAT_MS[c.cat]}</span>
          {known && <span class="tag known">faham</span>}
          {state.value.edits[id] && <span class="tag">{state.value.edits[id].ok ? 'disemak' : 'dibetulkan'}</span>}
        </div>
        <div class="lemma ar" lang="ar">{c.lemma}</div>
        <div class={'meaning' + (c.meaning ? '' : ' empty')} lang="ms">{c.meaning || 'Makna belum disediakan'}</div>
        <div class="impact">{known ? 'Sudah dikira' : 'Faham perkataan ini'} <b>+{impactPct(c.freq, idx().total)}%</b> Quran</div>
        {d ? <Facts d={d} root={c.root} /> : <div class="muted" style={{ padding: '20px' }}>Memuat…</div>}
      </div>

      {d && g && <Derivs g={g} self={id} />}
      {d && d.forms.length > 1 && (
        <>
          <div class="h2">Bentuk dalam Quran <span class="muted" style={{ fontSize: '15px' }}>{d.nForms}</span></div>
          <div class="chips" dir="rtl">
            {d.forms.map(([f, n]) => <span class="formchip" key={f}><span class="ar" lang="ar">{f}</span><span class="c">×{n}</span></span>)}
          </div>
        </>
      )}
      {d && <Ayat d={d} />}

      <div class="actions">
        <div class="inner">
          {seq ? (
            <>
              <button class="btn btn-light" onClick={belum}>Belum</button>
              <button class="btn btn-accent" onClick={faham}>Faham<span class="arrow"><IconArrow /></span></button>
            </>
          ) : known ? (
            <>
              <button class="btn btn-light" onClick={belum} aria-label="Nyahtanda"><IconUndo size={22} /></button>
              <button class="btn btn-dark" onClick={() => back('/')}>Sudah faham · Kembali</button>
            </>
          ) : (
            <>
              <button class="btn btn-light" onClick={() => back('/')}>Kembali</button>
              <button class="btn btn-accent" onClick={faham}>Faham<span class="arrow"><IconCheck /></span></button>
            </>
          )}
        </div>
      </div>
      {report && <EditSheet id={id} lemma={c.lemma} meaning={c.meaning} orig={c.orig} onClose={() => setReport(false)} />}
    </div>
  );
}

function Facts({ d, root }: { d: LemmaDetail; root: string }) {
  const s = d.sarf;
  return (
    <div class="facts">
      {root && <div class="fact"><span class="k">Akar</span><span class="v"><span class="ar rootletters" lang="ar">{root}</span></span></div>}
      <div class="fact"><span class="k">Jenis kata</span><span class="v">{d.posMs} <span class="ar muted" lang="ar" style={{ fontSize: '18px' }}>{d.posAr}</span></span></div>
      <div class="fact"><span class="k">Bentuk asal</span><span class="v"><span class="ar block" lang="ar">{d.lemma}</span><div class="muted" style={{ fontSize: '13px', fontWeight: 500 }}>{d.base}</div></span></div>
      {s?.bab && (
        <div class="fact"><span class="k">Wazan</span><span class="v">{s.bab}{s.wazan && <> · <span class="ar" lang="ar">{s.wazan}</span></>}{s.deriv && <div class="muted" style={{ fontSize: '13px', fontWeight: 500 }}>{s.deriv}{s.verb && <> daripada <span class="ar" lang="ar">{s.verb}</span></>}</div>}</span></div>
      )}
      {s?.table && s.table.length > 1 && (
        <div class="fact" style={{ display: 'block' }}>
          <span class="k">Struktur sarf (dalam Quran)</span>
          <div class="sarf" style={{ marginTop: '8px' }}>
            {s.table.map(([k, v]) => <div key={k}><span class="k">{k}</span><span class="ar" lang="ar">{v}</span></div>)}
          </div>
          {s.passive ? <div class="muted" style={{ fontSize: '12px', marginTop: '8px' }}>Bentuk pasif muncul {s.passive} kali.</div> : null}
        </div>
      )}
    </div>
  );
}

function Derivs({ g, self }: { g: GroupDetail; self: string }) {
  const others = groupCards(g.id).filter((x) => x.id !== self);
  if (!others.length) return null;
  return (
    <>
      <div class="h2">Terbitan lain dari akar <span class="muted" style={{ fontSize: '15px' }}>{others.length}</span></div>
      <div class="chips">
        {others.slice(0, 24).map((o) => {
          const k = isKnown(o.id);
          return (
            <a class="derivchip" href={`#/kad/${o.id}`} key={o.id}>
              <span class="ar" lang="ar">{o.lemma}</span>
              <span class="m">{o.meaning}</span>
              <span class={'st' + (k ? ' on' : '')}>{k ? <IconCheck /> : <span style={{ fontSize: '10px', fontWeight: 800 }} class="muted">{o.freq}</span>}</span>
            </a>
          );
        })}
      </div>
    </>
  );
}

function Ayat({ d }: { d: LemmaDetail }) {
  const locs = d.occ.split(',');
  const [n, setN] = useState(3);
  const [rows, setRows] = useState<{ loc: string; ayah: Ayah }[]>([]);
  useEffect(() => {
    let live = true;
    const want = locs.slice(0, n);
    Promise.all(want.map(async (l) => { const [s, a] = l.split(':').map(Number); const ay = await loadSurah(s); return { loc: l, ayah: ay[a - 1] }; })).then((r) => live && setRows(r));
    return () => { live = false; };
  }, [d.id, n]);
  return (
    <>
      <div class="h2">Ayat dengan perkataan ini <span class="muted" style={{ fontSize: '15px' }}>{fmt(locs.length)}</span></div>
      <div class="stack">
        {rows.map(({ loc, ayah }) => {
          const [s, a, w] = loc.split(':').map(Number);
          const S = surahName(s);
          return (
            <div class="ayah" key={loc}>
              <div class="ref"><span>{S.ms} {s}:{a}</span><span class="ar" lang="ar" style={{ fontSize: '15px', margin: 0 }}>{S.ar}</span></div>
              <p class="ar" lang="ar">{ayah[0].map((word, i) => <>{i === w ? <mark>{word}</mark> : word}{' '}</>)}</p>
              <div class="tr" lang="ms">{ayah[1]}</div>
            </div>
          );
        })}
      </div>
      {locs.length > n && (
        <button class="btn btn-dark btn-sm" style={{ marginTop: '12px' }} onClick={() => setN(n === 3 ? Math.min(locs.length, 20) : n + 20)}>
          {n === 3 ? `Lihat semua (${fmt(locs.length)})` : `Lagi (${fmt(locs.length - n)} berbaki)`}
        </button>
      )}
    </>
  );
}

function EditSheet({ id, lemma, meaning, orig, onClose }: { id: string; lemma: string; meaning: string; orig: string; onClose: () => void }) {
  const cur = state.value.edits[id];
  const [m, setM] = useState(meaning);
  const [ok, setOk] = useState(cur ? cur.ok : true);
  const submit = () => {
    const t = m.trim();
    if (!t) return;
    setEdit(id, { m: t, ok }); toast(ok ? 'Makna disimpan · disemak' : 'Makna disimpan'); onClose();
  };
  const reset = () => { setEdit(id, null); toast('Makna asal dikembalikan'); onClose(); };
  return (
    <div class="sheet-bg" onClick={onClose}>
      <div class="sheet stack" onClick={(e) => e.stopPropagation()}>
        <div class="row"><b class="grow" style={{ fontSize: '19px' }}>Betulkan makna</b><span class="ar" lang="ar" style={{ fontSize: '28px' }}>{lemma}</span></div>
        <textarea class="short" value={m} onInput={(e) => setM((e.target as HTMLTextAreaElement).value)} autoFocus />
        <label class="checkrow"><input type="checkbox" checked={ok} onChange={(e) => setOk((e.target as HTMLInputElement).checked)} /> Tandakan sebagai disemak</label>
        {cur && <div class="muted" style={{ fontSize: '13px' }}>Draf asal: {orig}</div>}
        <div class="muted" style={{ fontSize: '13px' }}>Disimpan dalam peranti dan ikut dieksport bersama sandaran.</div>
        <div class="row">
          {cur && <button class="btn btn-dark btn-sm grow" onClick={reset} style={{ justifyContent: 'center' }}>Kembalikan asal</button>}
          <button class="btn btn-accent btn-sm grow" onClick={submit} style={{ justifyContent: 'center' }}>Simpan</button>
        </div>
      </div>
    </div>
  );
}
