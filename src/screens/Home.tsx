import { idx, surahName } from '../data';
import { state, knownCount, save } from '../store';
import { coveragePct, currentCard, focusLabel, fmt, pct, todayCount } from '../logic';
import { go, LargeTitle, Row, Ring, IconArrow, IconGear, IconX, IconChevron } from '../ui';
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
      <LargeTitle title="Hari ini" sub={today()} right={<a class="round" href="#/tetapan" aria-label="Tetapan"><IconGear /></a>} />

      {next ? (
        <button class="hero" onClick={begin}>
          <div class="grow">
            <div class="hero-t">{focus ? `Belajar ${fl}` : kc ? 'Sambung belajar' : 'Mula belajar'}</div>
            <div class="hero-s">Seterusnya · {next.meaning || '…'}</div>
          </div>
          <span class="ar" lang="ar">{next.lemma}</span>
          <span class="go"><IconArrow /></span>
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

      <a class="panel row" href="#/kemajuan" aria-label={`Kemajuan: ${pct(cov)} peratus`}>
        <div class="ringwrap"><Ring value={cov / 100} size={64} /></div>
        <div class="grow">
          <div class="big">{pct(cov)}%</div>
          <div class="foot muted">perkataan Al-Quran anda fahami</div>
        </div>
        <span class="chev"><IconChevron /></span>
      </a>

      <div class="stat-grid">
        <div class="panel stat"><div class="foot muted">Hari ini</div><div class="n">{fmt(td)}</div><div class="foot muted">perkataan baharu</div></div>
        <a class="panel stat" href="#/perkataan?t=faham"><div class="foot muted">Jumlah difahami</div><div class="n">{fmt(kc)}</div><div class="foot muted">daripada {fmt(ix.cards.length)}</div></a>
      </div>

      <div class="section">Belajar ikut</div>
      <div class="group">
        <Row href="#/baca" title="Surah atau juzuk tertentu" sub="Fokus pada perkataan dalam bacaan anda" />
        <Row href="#/perkataan" title="Akar perkataan" sub="Pilih sendiri dari senarai akar" />
      </div>

      {needExport && (
        <div class="group">
          <Row href="#/tetapan" title="Simpan sandaran" sub={`${fmt(kc - state.value.lastExportKnown)} perkataan baharu sejak sandaran terakhir`} />
        </div>
      )}
    </div>
  );
}
