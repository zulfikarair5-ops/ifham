import { idx, surahName } from '../data';
import { state, knownCount, save } from '../store';
import { coveragePct, currentCard, focusLabel, fmt, pct, todayCount } from '../logic';
import { go, Row, IconArrow, IconX, IconChevron, IconCheck, IconCards, IconBook } from '../ui';
import masjid from '../img/masjid.webp';
import { startSession } from './Card';

const DAYS = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
const MONTHS = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
const today = () => { const d = new Date(); return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`; };

export function Home() {
  const ix = idx();
  const next = currentCard();
  const focus = state.value.focus;
  const fl = focus ? focusLabel(focus, (n) => surahName(n).ms) : '';
  const cov = coveragePct.value;
  const kc = knownCount.value;
  const td = todayCount(state.value.known);
  const needExport = kc - state.value.lastExportKnown >= 100;
  const begin = () => { if (next) { startSession(); go(`/kad/${next.id}?s=1`); } };
  const pc = Math.max(0, Math.min(1, cov / 100));
  return (
    <div class="stack">
      <section class="home-hero" style={{ backgroundImage: `url(${masjid})` }}>
        <div class="hh-brand"><img class="hh-wm" src={import.meta.env.BASE_URL + 'icons/v5/wordmark.svg'} alt="Ifham" width="84" height="30" /></div>
        <div class="hh-in">
          <div class="hh-date">{today()}</div>
          <h1 class="hh-title">Kenali<br />bahasa<br /><span>al-Quran</span></h1>
          {next ? (
            <>
              <div class="hh-next">
                <span class="ar" lang="ar">{next.lemma}</span>
                <span class="hh-nm"><span class="hh-k">{focus ? `Seterusnya · ${fl}` : 'Perkataan seterusnya'}</span><span class="hh-m">{next.meaning || '…'}</span></span>
              </div>
              <button class="hh-cta" onClick={begin}>{kc ? 'Sambung belajar' : 'Mula belajar'}<IconArrow /></button>
            </>
          ) : (
            <div class="hh-sub">Alhamdulillah! {focus ? `Semua perkataan dalam ${fl} sudah difahami.` : 'Semua perkataan dalam jenis pilihan anda sudah difahami.'}</div>
          )}
        </div>
      </section>
      {focus && (
        <div class="focusbar">
          <span class="grow">Mod fokus: <b>{fl}</b></span>
          <button class="pill" onClick={() => save({ focus: null })}><IconX size={16} /> Tamatkan</button>
        </div>
      )}

      <a class="panel gauge-card" href="#/kemajuan" aria-label={`Kemajuan: ${pct(cov)} peratus`}>
        <div class="row"><span class="grow headline">Kemajuan anda</span><span class="chev"><IconChevron /></span></div>
        <div class="gauge">
          <svg viewBox="0 0 200 112" aria-hidden="true">
            <path d="M16 100a84 84 0 0 1 168 0" fill="none" stroke="var(--surface-3)" stroke-width="16" stroke-linecap="round" />
            <path d="M16 100a84 84 0 0 1 168 0" fill="none" stroke="var(--accent)" stroke-width="16" stroke-linecap="round" pathLength="100" stroke-dasharray={`${pc * 100} 100`} />
          </svg>
          <div class="gauge-v"><b>{pct(cov)}<small>%</small></b><span>Perkataan difahami</span></div>
        </div>
        <div class="gstats">
          <div><IconCheck /><span>Hari ini</span><b>{fmt(td)}</b><small>perkataan</small></div>
          <div><IconCards /><span>Difahami</span><b>{fmt(kc)}</b><small>perkataan</small></div>
          <div><IconBook /><span>Berbaki</span><b>{fmt(ix.cards.length - kc)}</b><small>perkataan</small></div>
        </div>
      </a>

      <div class="section">Belajar ikut</div>
      <div class="group">
        <Row href="#/kemajuan?t=surah" title="Surah tertentu" sub="Fokus pada perkataan dalam surah yang anda baca" />
      </div>

      {needExport && (
        <div class="group">
          <Row href="#/tetapan" title="Simpan sandaran" sub={`${fmt(kc - state.value.lastExportKnown)} perkataan baharu sejak sandaran terakhir`} />
        </div>
      )}
    </div>
  );
}
