import { Jalalain } from '../Tafsir';
import { useEffect, useRef, useState } from 'preact/hooks';
import { signal } from '@preact/signals';
import type { ComponentChildren } from 'preact';
import { alignWord } from '../align';
import { card as getCard, groupCards, loadGroup, loadSurah, surahName, idx, byOrder, type GroupDetail, type LemmaDetail, type Ayah } from '../data';
import { state, save, setKnown, setSkipped, isKnown, setEdit } from '../store';
import { nextCard, returningCard, focusLabel, fmt, impactPct, coveragePct, currentCard, pct } from '../logic';
import { go, back, toast, Sheet, IconArrow, IconBack, IconCheck, IconEdit, IconX, IconDown, IconChevron, IconHome } from '../ui';

// ---------- learning session (10 cards) ----------
export const SESSION = 10;
// ids = cards met in this session, in order; res = what was decided on each (f = Faham, l = Langkau).
// Position comes from the current card's place in ids, so going back and forward never counts a card twice.
// re = skipped words brought back in this session; they do not move the learner's place in the queue.
type Session = { ids: string[]; re: string[]; res: Record<string, 'f' | 'l'>; cov: number };
const session = signal<Session | null>(null);
const newSession = () => { session.value = { ids: [], re: [], res: {}, cov: coveragePct.value }; };
export const startSession = () => { save({ sess: state.value.sess + 1 }); newSession(); };
const RETURN_AT = [3, 6, 9]; // places (from 0) where a skipped word may come back: at most 3 of 10 cards
const tally = (s: Session) => { const v = Object.values(s.res); return { done: v.length, known: v.filter((x) => x === 'f').length }; };
const open = signal<Record<string, boolean>>({});

const CAT_MS: Record<string, string> = {};

export function CardScreen({ id, seq, re }: { id: string; seq: boolean; re?: boolean }) {
  const c = getCard(id);
  const [g, setG] = useState<GroupDetail | null>(null);
  const [failed, setFailed] = useState(false);
  const [report, setReport] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number; dx: number; lock?: boolean } | null>(null);

  useEffect(() => {
    if (!c) return;
    loadGroup(c.group).then(setG, () => setFailed(true));
    if (seq && !re) { const f = state.value.focus; if (f) { if (f.cur !== c.order) save({ focus: { ...f, cur: c.order } }); } else if (state.value.cursor !== c.order) save({ cursor: c.order }); }
    // preload the next 3 cards' groups
    const seen = new Set([id]); for (let i = 0; i < 3; i++) { const n = nextCard(seen); if (!n) break; loadGroup(n.group).catch(() => {}); seen.add(n.id); }
  }, [id]);

  if (!c) return <div><p>Kad tidak dijumpai.</p></div>;
  if (!Object.keys(CAT_MS).length) for (const k of idx().cats) CAT_MS[k.id] = k.ms;
  const d = g?.lemmas.find((l) => l.id === id);
  const known = isKnown(id);

  if (seq && !session.value) newSession();
  if (seq && session.value && !session.value.ids.includes(id) && session.value.ids.length < SESSION) session.value = { ...session.value, ids: [...session.value.ids, id], re: re ? [...session.value.re, id] : session.value.re };
  const ses = seq ? session.value : null;
  const pos = ses ? ses.ids.indexOf(id) : -1;
  const step = (k: boolean) => {
    const s = session.value; if (!s) return;
    const r = k ? 'f' : s.res[id] === 'f' ? 'f' : 'l'; // Langkau on a card already understood keeps it as Faham
    session.value = { ...s, res: { ...s.res, [id]: r } };
  };
  const show = (n: string, back = !!session.value?.re.includes(n)) => go(`/kad/${n}?s=1${back ? '&r=1' : ''}`, true);
  const goNext = () => {
    const s = session.value;
    if (s && pos >= 0 && pos < s.ids.length - 1) return show(s.ids[pos + 1]); // revisiting: step forward through cards already met
    if (s && s.ids.length >= SESSION) return go('/sesi', true);
    const met = new Set(s?.ids);
    const again = s && RETURN_AT.includes(s.ids.length) ? returningCard(met) : undefined;
    const n = again || nextCard(met);
    if (n) show(n.id, !!again);
    else { toast(state.value.focus ? 'Semua perkataan di bahagian ini sudah difahami' : 'Tiada kad lagi dalam jenis pilihan anda'); go('/sesi', true); }
  };
  const prevId = ses && pos > 0 ? ses.ids[pos - 1] : null;
  const goPrev = () => { if (prevId) show(prevId); };
  const faham = () => {
    setKnown(id, true);
    if (seq) { step(true); goNext(); }
    // outside a session the button itself flips to "Sudah faham" (tap again to undo), so no toast
  };
  const langkau = () => { step(false); setSkipped(id); goNext(); };
  const unmark = () => setKnown(id, false);

  // swipe (sequence mode only): left = langkau, right = previous card
  const onStart = (e: TouchEvent) => { if (!seq) return; const t = e.touches[0]; touch.current = { x: t.clientX, y: t.clientY, dx: 0 }; };
  const onMove = (e: TouchEvent) => {
    const s = touch.current; if (!s) return; const t = e.touches[0]; const dx = t.clientX - s.x, dy = t.clientY - s.y;
    if (s.lock === undefined) s.lock = Math.abs(dx) > Math.abs(dy) + 4; if (!s.lock) return;
    s.dx = dx; if (ref.current) ref.current.style.transform = `translateX(${dx}px) rotate(${dx / 40}deg)`;
  };
  const onEnd = () => {
    const s = touch.current; touch.current = null; const el = ref.current; if (!s || !el) return;
    el.style.transition = 'transform 200ms ease';
    if (s.dx < -70) { el.style.transform = 'translateX(-120%)'; setTimeout(langkau, 160); }
    else if (s.dx > 70 && prevId) { el.style.transform = 'translateX(120%)'; setTimeout(goPrev, 160); }
    else el.style.transform = '';
    setTimeout(() => { if (el) el.style.transition = ''; }, 220);
  };
  const edited = state.value.edits[id];
  const t = ses ? tally(ses) : { done: 0, known: 0 };

  return (
    <div>
      <div class={'topbar' + (seq ? ' sesstop' : '')}>
        {seq ? <span style={{ width: '44px', flex: 'none' }} /> : <button class="round" onClick={() => back('/')} aria-label="Kembali"><IconBack /></button>}
        <div class="grow center">
          {seq ? (
            <div class="sessbar" role="progressbar" aria-valuemin={1} aria-valuemax={SESSION} aria-valuenow={pos + 1} aria-valuetext={`Kad ${pos + 1} daripada ${SESSION}, ${t.known} faham`} aria-label="Kemajuan sesi">
              <div class="segs">
                {Array.from({ length: SESSION }, (_, i) => {
                  const sid = ses?.ids[i];
                  const cls = i === pos ? 'cur' : sid && ses?.res[sid] === 'f' ? 'f' : sid && ses?.res[sid] === 'l' ? 'l' : '';
                  return <i key={i} class={cls} />;
                })}
              </div>
              <div class="foot muted">{state.value.focus ? focusLabel(state.value.focus, (n) => surahName(n).ms) + ' · ' : ''}Kad {pos + 1} / {SESSION}{t.known ? ` · ${t.known} faham` : ''}</div>
            </div>
          ) : null}
        </div>
        <button class="round" onClick={() => setReport(true)} aria-label="Betulkan makna"><IconEdit /></button>
      </div>

      <div class="wcard" ref={ref} onTouchStart={onStart} onTouchMove={onMove} onTouchEnd={onEnd}>
        <div class="meta">
          {CAT_MS[c.cat]} · muncul {fmt(c.freq)} kali
          {known && <span class="tag known">faham</span>}
          {edited && <span class="tag">{edited.ok ? 'disemak' : 'dibetulkan'}</span>}
        </div>
        <div class="lemma ar" lang="ar">{c.lemma}</div>
        <div class={'meaning' + (c.meaning ? '' : ' empty')} lang="ms">{c.meaning || 'Makna belum disediakan'}</div>
        <div class="impact">{known ? <>Sudah dikira dalam liputan anda</> : <><b>+{impactPct(c.freq, idx().total)}%</b> Al-Quran bila anda faham</>}</div>
      </div>

      {!d && failed ? <div class="empty"><b>Butiran tidak dapat dimuat</b><div>Sambung ke internet, atau muat turun data untuk luar talian di Tetapan.</div></div> : !d ? <div class="skel" style={{ height: '120px', marginTop: '12px' }} /> : (
        <>
          {(d.umd || d.muf || g?.jab || g?.maq) && <Kamus umd={d.umd} jab={g?.jab} muf={d.muf} maq={g?.maq} root={c.root} />}
          <Ayat d={d} example />
          {g && <RootFamily g={g} self={id} root={c.root} lemma={c.lemma} meaning={c.meaning} own={d.forms} />}
          <TabCard items={[
            { k: 'nahu', label: 'Tatabahasa', body: <Facts d={d} root={c.root} /> },
            ...(d.forms.length > 1 ? [{ k: 'forms', label: 'Bentuk', sub: `${fmt(d.nForms)} bentuk berbeza dalam Al-Quran`, body: <Forms d={d} /> }] : []),
            { k: 'ayat', label: 'Semua ayat', sub: `${fmt(d.occ.split(',').length)} ayat`, body: <Ayat d={d} /> },
          ]} />
        </>
      )}

      <div class="actions">
        <div class={'inner' + (seq ? ' three' : ' one')}>
          {seq ? (
            <>
              <button class="btn btn-dark btn-icon" onClick={() => go('/')} aria-label="Ke menu utama"><IconHome /></button>
              <button class="btn btn-dark" onClick={langkau}>Langkau</button>
              <button class="btn btn-accent center-btn" onClick={faham}>Faham <IconCheck size={22} /></button>
            </>
          ) : known ? (
            <button class="btn btn-dark center-btn" onClick={unmark} aria-label="Sudah faham. Ketik untuk buang tanda"><IconCheck size={22} /> Sudah faham</button>
          ) : (
            <button class="btn btn-accent center-btn" onClick={faham}>Tanda faham <IconCheck size={22} /></button>
          )}
        </div>
      </div>
      {report && <EditSheet id={id} lemma={c.lemma} meaning={c.meaning} orig={c.orig} onClose={() => setReport(false)} />}
    </div>
  );
}

function Forms({ d }: { d: LemmaDetail }) {
  const [all, setAll] = useState(false);
  const list = all ? d.forms : d.forms.slice(0, 9);
  return (
    <>
      <div class="chips forms">
        {list.map(([f, n]) => (
          <span class="formchip" key={f}><span class="ar" lang="ar">{f}</span><span class="c">{fmt(n)}×</span></span>
        ))}
      </div>
      {d.forms.length > 9 && <button class="linkbtn" onClick={() => setAll(!all)}>{all ? 'Tunjuk kurang' : `Tunjuk ${d.forms.length - 9} lagi`}</button>}
      {d.nForms > d.forms.length && all && <div class="foot muted" style={{ marginTop: '4px' }}>Dipaparkan {d.forms.length} bentuk paling kerap daripada {fmt(d.nForms)}.</div>}
    </>
  );
}

function Tr({ ayah, w }: { ayah: Ayah; w: number }) {
  const tr = ayah[1];
  const cards = (ayah[2]?.[w] || '').split('.').filter(Boolean).map((o) => byOrder(+o)).filter(Boolean);
  const sp = alignWord(tr, cards, w, ayah[0].length)[0];
  if (!sp) return <>{tr}</>;
  return <>{tr.slice(0, sp.start)}<mark>{tr.slice(sp.start, sp.end)}</mark>{tr.slice(sp.end)}</>;
}

function Disclosure({ k, title, sub, children }: { k: string; title: ComponentChildren; sub?: ComponentChildren; children: ComponentChildren }) {
  const on = !!open.value[k];
  return (
    <div class="disc">
      <button class="lrow" onClick={() => (open.value = { ...open.value, [k]: !on })} aria-expanded={on}>
        <div class="grow"><div class="t">{title}</div>{sub && <div class="s">{sub}</div>}</div>
        <span class={'chev' + (on ? ' up' : '')}><IconDown /></span>
      </button>
      {on && <div class="disc-body">{children}</div>}
    </div>
  );
}

export function SessionDone() {
  const s = session.value;
  const t = s ? tally(s) : null;
  const next = currentCard();
  const gain = s ? coveragePct.value - s.cov : 0;
  const more = () => { startSession(); if (next) go(`/kad/${next.id}?s=1`, true); };
  return (
    <div class="stack done">
      <div class="done-badge"><IconCheck size={40} /></div>
      <h1 class="center">Sesi selesai</h1>
      <div class="center muted body">{t ? `${t.known} perkataan baharu difahami daripada ${t.done} kad.` : 'Bagus!'}</div>
      <div class="panel center">
        <div class="foot muted">Liputan Al-Quran kini</div>
        <div class="big">{pct(coveragePct.value)}%</div>
        {gain > 0.005 && <div class="foot accent-text">+{gain.toFixed(2)}% dalam sesi ini</div>}
      </div>
      <div class="actions"><div class="inner">
        <button class="btn btn-dark" onClick={() => go('/', true)}>Selesai</button>
        {next ? <button class="btn btn-accent center-btn" onClick={more}>{SESSION} lagi <IconArrow size={22} /></button> : <span />}
      </div></div>
    </div>
  );
}

function Facts({ d, root }: { d: LemmaDetail; root: string }) {
  const s = d.sarf;
  return (
    <div class="facts">
      {root && <div class="fact"><span class="k">Akar</span><span class="v"><span class="ar rootletters" lang="ar">{root}</span></span></div>}
      <div class="fact"><span class="k">Jenis kata</span><span class="v">{d.posMs} <span class="ar muted" lang="ar" style={{ fontSize: '18px' }}>{d.posAr}</span></span></div>
      <div class="fact"><span class="k">Kata dasar</span><span class="v"><span class="ar block" lang="ar">{d.lemma}</span><div class="muted" style={{ fontSize: '13px', fontWeight: 500 }}>{d.base}</div></span></div>
      {s?.bab && (
        <div class="fact"><span class="k">Wazan</span><span class="v">{s.bab}{s.wazan && <> · <span class="ar" lang="ar">{s.wazan}</span></>}{s.deriv && <div class="muted" style={{ fontSize: '13px', fontWeight: 500 }}>{s.deriv}{s.verb && <> daripada <span class="ar" lang="ar">{s.verb}</span></>}</div>}</span></div>
      )}
      {s?.table && s.table.length > 1 && (
        <div class="fact" style={{ display: 'block' }}>
          <span class="k">Struktur sarf</span>
          <div class="sarf" style={{ marginTop: '8px' }}>
            {s.table.map(([k, v]) => <div key={k}><span class="k">{k}</span><span class="ar" lang="ar">{v}</span></div>)}
          </div>
          {s.passive ? <div class="muted" style={{ fontSize: '12px', marginTop: '8px' }}>Bentuk pasif muncul {s.passive} kali.</div> : null}
        </div>
      )}
    </div>
  );
}

/** words sharing this root, shown open on the card: lemma, meaning and how it appears in the Quran */
function RootFamily({ g, self, root, lemma, meaning, own }: { g: GroupDetail; self: string; root: string; lemma: string; meaning: string; own: [string, number][] }) {
  const [all, setAll] = useState(false);
  const others = groupCards(g.id).filter((x) => x.id !== self);
  if (!root || !others.length) return null;
  const forms = new Map(g.lemmas.map((l) => [l.id, l.forms] as const));
  const list = all ? others : others.slice(0, 5);
  return (
    <section class="family" aria-label="Perkataan lain dari akar yang sama">
      <div class="family-h">
        <div class="grow"><div class="t">Sekeluarga akar <bdi class="ar rootinline" lang="ar">{root}</bdi></div><div class="s">{others.length} perkataan lain · faham satu, mudah faham semua</div></div>
      </div>
      <div class="family-list">
        <div class="famrow self">
          <span class="ar lem" lang="ar">{lemma}</span>
          <div class="grow" style={{ minWidth: 0 }}>
            <div class="t">{meaning || '—'} <span class="here">· kad ini</span></div>
            {own.length > 0 && <div class="fs" lang="ar" dir="rtl">{own.slice(0, 3).map(([f]) => <span class="ar" key={f}>{f}</span>)}</div>}
          </div>
        </div>
        {list.map((o) => {
          const k = isKnown(o.id);
          const fs = (forms.get(o.id) || []).slice(0, 3);
          return (
            <a class="famrow" href={`#/kad/${o.id}`} key={o.id}>
              <span class="ar lem" lang="ar">{o.lemma}</span>
              <div class="grow" style={{ minWidth: 0 }}>
                <div class="t">{o.meaning || '—'}</div>
                {fs.length > 0 && <div class="fs" lang="ar" dir="rtl">{fs.map(([f]) => <span class="ar" key={f}>{f}</span>)}</div>}
              </div>
              <span class={'st' + (k ? ' on' : '')} aria-label={k ? 'Difahami' : `muncul ${o.freq} kali`}>{k ? <IconCheck /> : <span class="cnt">{fmt(o.freq)}</span>}</span>
            </a>
          );
        })}
      </div>
      {others.length > 5 && <button class="linkbtn" onClick={() => setAll(!all)}>{all ? 'Tunjuk kurang' : `Tunjuk ${others.length - 5} lagi`}</button>}
    </section>
  );
}

function Ayat({ d, example }: { d: LemmaDetail; example?: boolean }) {
  const locs = d.occ.split(',');
  const [n, setN] = useState(example ? 1 : 5);
  const [rows, setRows] = useState<{ loc: string; ayah: Ayah }[]>([]);
  useEffect(() => {
    let live = true;
    const want = locs.slice(0, n);
    Promise.all(want.map(async (l) => { const [s, a] = l.split(':').map(Number); const ay = await loadSurah(s); return { loc: l, ayah: ay[a - 1] }; })).then((r) => live && setRows(r));
    return () => { live = false; };
  }, [d.id, n]);
  if (!rows.length) return <div class="skel" style={{ height: '110px', marginTop: example ? '12px' : 0 }} />;
  return (
    <>
      <div class="stack" style={{ gap: '10px', marginTop: example ? '12px' : 0 }}>
        {rows.map(({ loc, ayah }) => {
          const [s, a, w] = loc.split(':').map(Number);
          const S = surahName(s);
          return (
            <div class="ayah" key={loc}>
              <a class="ayah-link" href={`#/baca/${s}?a=${a}`}>
                <div class="ref"><span>{example ? 'Contoh ayat · ' : ''}{S.ms} {s}:{a}</span><span class="ar" lang="ar">{S.ar}</span></div>
                <p class="ar" lang="ar">{ayah[0].map((word, i) => <>{i === w ? <mark>{word}</mark> : word}{' '}</>)}</p>
                <div class="tr" lang="ms"><Tr ayah={ayah} w={w} /></div>
              </a>
              <Jalalain s={s} a={a} />
            </div>
          );
        })}
      </div>
      {!example && locs.length > n && (
        <button class="btn btn-dark btn-sm center-btn" style={{ marginTop: '12px' }} onClick={() => setN(n + 20)}>Lagi · {fmt(locs.length - n)} berbaki</button>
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
    <Sheet onClose={onClose} label="Betulkan makna">
        <div class="row"><b class="grow title3">Betulkan makna</b><span class="ar" lang="ar" style={{ fontSize: '28px' }}>{lemma}</span></div>
        <textarea class="short" value={m} onInput={(e) => setM((e.target as HTMLTextAreaElement).value)} autoFocus />
        <label class="checkrow"><input type="checkbox" checked={ok} onChange={(e) => setOk((e.target as HTMLInputElement).checked)} /> Tandakan sebagai disemak</label>
        {cur && <div class="foot muted">Draf asal: {orig}</div>}
        <div class="foot muted">Disimpan dalam peranti dan ikut dieksport bersama sandaran.</div>
        <div class="row">
          {cur && <button class="btn btn-dark btn-sm grow center-btn" onClick={reset}>Kembalikan asal</button>}
          <button class="btn btn-accent btn-sm grow center-btn" onClick={submit}>Simpan</button>
        </div>
    </Sheet>
  );
}

type UEntry = { ar: string; ms: string; pg: string };
type JEntry = { ms: string; pg: string };
/* Pautan ke shamela.ws.
   'Umdat al-Huffaz (kitab 17829): id = halaman cetakan + jarak ikut jilid (disemak pada shamela.ws).
   al-Mu'jam al-Ishtiqaqi, Jabal (kitab 21017): nombor halaman bersambung, id = halaman − 1. */
const UMD_OFF: Record<number, number> = { 1: -36, 2: 515, 3: 945, 4: 1392 }
function umdUrl(pg: string): string {
  const [v, p] = (pg || '').split('/').map(n => parseInt(n, 10))
  return v in UMD_OFF && p ? `https://shamela.ws/book/17829/${p + UMD_OFF[v]}` : 'https://shamela.ws/book/17829'
}
function jabUrl(pg: string): string {
  const p = parseInt(pg, 10)
  return p ? `https://shamela.ws/book/21017/${p - 1}` : 'https://shamela.ws/book/21017'
}
/* Pautan ke shamela.ws. Mufradat (kitab 23636): id = halaman cetakan − 18.
   Maqayis (kitab 21710): jarak berbeza ikut jilid; titik rujukan disemak pada shamela.ws. */
const MAQ_ANCHORS: Record<number, [number, number][]> = {
  1: [[21, 65], [133, 177], [407, 450]],
  2: [[15, 575], [200, 760], [381, 941], [440, 1000]],
  3: [[15, 1085], [232, 1300], [471, 1536]],
  4: [[9, 1550], [259, 1800], [460, 2000], [513, 2053]],
  5: [[5, 2058], [199, 2250], [450, 2500]],
  6: [[41, 2575], [159, 2692]],
}
function shamelaUrl(muf: boolean, pg: string): string {
  if (muf) {
    const p = parseInt(pg, 10)
    return p ? `https://shamela.ws/book/23636/${p - 18}` : 'https://shamela.ws/book/23636'
  }
  const [v, p] = (pg || '').split('/').map(n => parseInt(n, 10))
  const a = MAQ_ANCHORS[v]
  if (!a || !p) return 'https://shamela.ws/book/21710'
  let lo = a[0], hi = a[a.length - 1]
  for (const x of a) { if (x[0] <= p) lo = x; if (x[0] >= p) { hi = x; break } }
  const off = lo === hi || hi[0] === lo[0] ? lo[1] - lo[0]
    : Math.round(lo[1] - lo[0] + ((p - lo[0]) * ((hi[1] - hi[0]) - (lo[1] - lo[0]))) / (hi[0] - lo[0]))
  return `https://shamela.ws/book/21710/${p + off}`
}

type KEntry = UEntry;
const quranBrackets = (s: string) => s.replace(/\{([^{}]*)\}/g, '﴿$1﴾')

function Kamus({ umd, jab, muf, maq, root }: { umd?: UEntry; jab?: JEntry; muf?: KEntry; maq?: KEntry; root: string }) {
  const tabs = [...(umd || muf ? ['q' as const] : []), ...(jab || maq ? ['a' as const] : [])];
  const [pick, setTab] = useState<'q' | 'a'>(tabs[0]);
  const tab = tabs.includes(pick) ? pick : tabs[0];
  const label = { q: 'Makna perkataan', a: 'Makna akar kata' };
  return (
    <section class="kamus2" aria-label="Kamus">
      <FixedTabs items={tabs.map((k) => ({ k, label: label[k] }))} cur={tab} onPick={(k) => setTab(k as 'q' | 'a')} />
      {tab === 'q' && umd ? (
        <div class="kbody k-q" key="q">
          <p class="kms" lang="ms">{umd.ms}</p>
          <p class="kar ar" lang="ar">{quranBrackets(umd.ar)}</p>
          <div class="kfoot"><span /><a class="src" href={umdUrl(umd.pg)} target="_blank" rel="noopener">{`ʿUmdat al-Huffaz, al-Samin al-Halabi · ${umd.pg}`} ↗</a></div>
        </div>
      ) : tab === 'q' && muf ? (
        <div class="kbody k-q" key="q">
          <p class="kms" lang="ms">{muf.ms}</p>
          <p class="kar ar" lang="ar">{muf.ar}</p>
          <div class="kfoot"><span /><a class="src" href={shamelaUrl(true, muf.pg)} target="_blank" rel="noopener">{`al-Mufradat, al-Raghib · h. ${muf.pg}`} ↗</a></div>
        </div>
      ) : jab ? (
        <div class="kbody k-a" key="a">
          {root && <div class="kroot ar" lang="ar">{root}</div>}
          <p class="kms" lang="ms">{jab.ms}</p>
          <div class="kfoot"><span /><a class="src" href={jabUrl(jab.pg)} target="_blank" rel="noopener">{`al-Muʿjam al-Ishtiqaqi, Jabal · h. ${jab.pg}`} ↗</a></div>
        </div>
      ) : maq ? (
        <div class="kbody k-a" key="a">
          {root && <div class="kroot ar" lang="ar">{root}</div>}
          <p class="kms" lang="ms">{maq.ms}</p>
          <p class="kar ar" lang="ar">{maq.ar}</p>
          <div class="kfoot"><span /><a class="src" href={shamelaUrl(false, maq.pg)} target="_blank" rel="noopener">{`Maqayis al-Lughah, Ibn Faris · ${maq.pg}`} ↗</a></div>
        </div>
      ) : null}
      <div class="knote">{tab === 'q' || maq ? 'Terjemahan Melayu petikan kitab: draf tidak rasmi' : 'Ringkasan Melayu kami berdasarkan kitab ini (draf tidak rasmi). Teks asal di pautan.'}</div>
    </section>
  );
}

type TabItem = { k: string; label: string; sub?: ComponentChildren; body: ComponentChildren };
const CURVE_D = 'M0 60 C 22 60 26 0 52 0 L 178 0 Q 200 0 200 22 L 200 60 Z';
const FIRST_D = 'M0 60 L 0 22 Q 0 0 22 0 L 178 0 Q 200 0 200 22 L 200 60 Z';
function BackTabShape({ first }: { first?: boolean }) {
  return (
    <svg class="kback-bg" viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="kshade" x1="0" y1="0" x2="0" y2="1"><stop offset="0.2" class="ks0" /><stop offset="0.68" class="ks1" /></linearGradient><linearGradient id="krim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="kr0" /><stop offset="0.25" class="kr1" /></linearGradient></defs>
      <path class="kb-fill" d={first ? FIRST_D : CURVE_D} />
      <path class="kb-shade" d={first ? FIRST_D : CURVE_D} />
      <path class="kb-rim" d={first ? FIRST_D : CURVE_D} vector-effect="non-scaling-stroke" stroke-width="1.2" />
    </svg>
  );
}
/* Tab berkedudukan tetap: tab yang ditekan hanya naik ke depan, tidak bertukar tempat. */
function FixedTabs({ items, cur, onPick }: { items: { k: string; label: string }[]; cur: string; onPick: (k: string) => void }) {
  return (
    <div class="ktabs kfix" role="tablist">
      {items.map((t, i) => {
        const on = t.k === cur;
        return (
          <button key={t.k} class={'kt' + (on ? ' on' : '')} role="tab" aria-selected={on}
            onClick={() => !on && onPick(t.k)} style={{ zIndex: on ? 30 : items.length - i }}>
            <BackTabShape first={i === 0} /><span>{t.label}</span>
          </button>
        );
      })}
    </div>
  );
}
function TabCard({ items }: { items: TabItem[] }) {
  const [cur, setCur] = useState(items[0].k);
  const a = items.find((i) => i.k === cur) || items[0];
  return (
    <section class="kamus2 tabcard">
      <FixedTabs items={items} cur={a.k} onPick={setCur} />
      <div class="kbody" key={a.k}>
        {a.sub && <div class="ksub">{a.sub}</div>}
        <div class="tc-body">{a.body}</div>
      </div>
    </section>
  );
}

