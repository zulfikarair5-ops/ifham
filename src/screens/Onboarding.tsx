import { useState } from 'preact/hooks';
import { idx } from '../data';
import { state, save } from '../store';
import { IconArrow, IconCheck } from '../ui';

export function Onboarding() {
  // common words are the ones a learner most likely knows already
  const first = [...idx().cards].sort((a, b) => b.freq - a.freq).slice(0, 50);
  const [picked, setPicked] = useState<Record<string, boolean>>(() => Object.fromEntries(first.filter((c) => state.value.known[c.id]).map((c) => [c.id, true])));
  const standalone = (navigator as any).standalone || matchMedia('(display-mode: standalone)').matches;
  const start = () => {
    const known = { ...state.value.known };
    for (const c of first) { if (picked[c.id]) known[c.id] ||= Date.now(); else delete known[c.id]; }
    save({ known, onboarded: true });
    location.hash = '/';
  };
  return (
    <main class="app no-nav stack" style={{ gap: '14px' }}>
      <div style={{ padding: '26px 4px 4px' }}>
        <div class="ar accent-text" lang="ar" style={{ fontSize: '64px', lineHeight: 1.4, textAlign: 'left' }}>اِفْهَمْ</div>
        <div class="display" style={{ marginBottom: '4px' }}>Ifham</div>
        <div class="title3" style={{ marginTop: '6px' }}>Fahami setiap perkataan Al-Quran, satu kad satu perkataan.</div>
      </div>
      <div class="panel stack steps" style={{ gap: '14px' }}>
        <div class="row"><span class="stepno">1</span><div class="grow">Kad bermula dengan perkataan yang <b>paling jarang</b> muncul dalam Al-Quran, kemudian beralih kepada yang lebih kerap.</div></div>
        <div class="row"><span class="stepno">2</span><div class="grow">Tekan <b>Faham</b> bila anda tahu maknanya. Sekali tekan sudah cukup.</div></div>
        <div class="row"><span class="stepno">3</span><div class="grow">Mahu fokus? Pilih satu surah dan belajar perkataan di dalamnya sahaja.</div></div>
      </div>
      {!standalone && (
        <div class="panel">
          <b>Tambah ke Skrin Utama</b>
          <div class="sub muted" style={{ marginTop: '4px' }}>Dalam Safari, ketik butang Kongsi kemudian "Add to Home Screen". App berfungsi tanpa internet dan kemajuan lebih selamat disimpan.</div>
        </div>
      )}
      <div class="title3" style={{ margin: '14px 4px 0' }}>Sudah tahu perkataan ini?</div>
      <div class="sub muted" style={{ margin: '0 4px' }}>Tanda yang anda sudah faham. Ia akan dilangkau. Boleh diubah kemudian.</div>
      <div class="group">
        {first.map((c) => { const on = !!picked[c.id]; return (
          <button class="lrow word" key={c.id} onClick={() => setPicked({ ...picked, [c.id]: !on })} aria-pressed={on}>
            <span class={'check' + (on ? ' on' : '')}>{on && <IconCheck />}</span>
            <div class="grow" style={{ textAlign: 'left' }}><div class="t">{c.meaning || '—'}</div><div class="s">muncul {c.freq.toLocaleString('ms-MY')} kali</div></div>
            <span class="ar" lang="ar">{c.lemma}</span>
          </button>
        ); })}
      </div>
      <div class="actions"><div class="inner" style={{ gridTemplateColumns: '1fr' }}>
        <button class="btn btn-accent" onClick={start}>{Object.values(picked).some(Boolean) ? `Mula belajar · ${Object.values(picked).filter(Boolean).length} ditanda` : 'Mula belajar'}<span class="arrow"><IconArrow /></span></button>
      </div></div>
    </main>
  );
}
