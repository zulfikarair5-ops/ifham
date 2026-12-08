import { idx, surahName } from '../data';
import { state, knownCount, save } from '../store';
import { coveragePct, currentCard, focusLabel, fmt, impactPct, pct, todayCount } from '../logic';
import { go, LargeTitle, Row, Ring, IconArrow, IconX, IconChevron } from '../ui';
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
  return (
    <div class="stack">
      <LargeTitle title="Hari ini" sub={today()} />

      {next ? (
        <button class="hero hero-xl" onClick={begin}>
          <div class="hero-k">{focus ? `Belajar ${fl}` : kc ? 'Perkataan seterusnya' : 'Perkataan pertama'}</div>
          <span class="ar hero-w" lang="ar">{next.lemma}</span>
          <div class="hero-m">{next.meaning || '…'}</div>
          <div class="hero-g">+{impactPct(next.freq, ix.total)}% Al-Quran bila anda faham</div>
          <span class="hero-btn">{kc ? 'Sambung belajar' : 'Mula belajar'} <IconArrow /></span>
        </button>
      ) : (
        <div class="panel"><b>Alhamdulillah!</b> {focus ? `Semua perkataan dalam ${fl} sudah difahami.` : 'Semua perkataan dalam jenis pilihan anda sudah difahami.'}</div>
      )}
      {focus && (
        <div class="focusbar">
          <span class="grow">Mod fokus: <b>{fl}</b></span>
          <button class="pill" onClick={() => save({ focus: null })}><IconX size={16} /> Tamatkan</button>
        </div>
      )}

      <a class="panel row mini-stats" href="#/kemajuan" aria-label={`Kemajuan: ${pct(cov)} peratus`}>
        <div class="ringwrap"><Ring value={cov / 100} size={40} /></div>
        <div class="ms"><b>{pct(cov)}%</b><span>Al-Quran</span></div>
        <div class="ms"><b>{fmt(td)}</b><span>hari ini</span></div>
        <div class="ms grow"><b>{fmt(kc)}</b><span>perkataan difahami</span></div>
        <span class="chev"><IconChevron /></span>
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
