import { useState } from 'preact/hooks';
import { idx } from '../data';
import { state, save } from '../store';
import { IconArrow, IconCheck } from '../ui';

export function Onboarding() {
  const first = idx().cards.slice(0, 50);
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
        <div class="ar" lang="ar" style={{ fontSize: '64px', lineHeight: 1.4, color: 'var(--accent)', textAlign: 'left' }}>اِفْهَمْ</div>
        <div class="display" style={{ fontSize: '48px' }}>Ifham</div>
        <div style={{ fontWeight: 700, fontSize: '18px', marginTop: '6px' }}>Fahami setiap perkataan Al-Quran, satu kad satu perkataan.</div>
      </div>
      <div class="panel stack" style={{ gap: '10px' }}>
        <div class="row"><span class="round accent" style={{ width: '36px', height: '36px', fontWeight: 800 }}>1</span><div class="grow">Kad disusun ikut <b>kekerapan</b>: perkataan yang paling banyak muncul datang dahulu, dikumpul ikut akar.</div></div>
        <div class="row"><span class="round accent" style={{ width: '36px', height: '36px', fontWeight: 800 }}>2</span><div class="grow">Tekan <b>Faham</b> bila anda tahu maknanya. Sekali tekan sudah cukup.</div></div>
        <div class="row"><span class="round accent" style={{ width: '36px', height: '36px', fontWeight: 800 }}>3</span><div class="grow">Beberapa ratus kad pertama sudah meliputi lebih separuh teks Al-Quran.</div></div>
      </div>
      {!standalone && (
        <div class="panel light">
          <b>Tambah ke Skrin Utama</b>
          <div style={{ fontSize: '14px', opacity: 0.75, marginTop: '4px' }}>Dalam Safari, ketik butang Kongsi kemudian "Add to Home Screen". App berfungsi tanpa internet dan kemajuan lebih selamat disimpan.</div>
        </div>
      )}
      <div class="h2" style={{ marginBottom: '0' }}>Sudah tahu perkataan ini?</div>
      <div class="muted" style={{ margin: '0 4px', fontSize: '14px' }}>Tanda yang anda sudah faham. Ia akan dilangkau.</div>
      <div class="stack" style={{ gap: '8px' }}>
        {first.map((c) => { const on = !!picked[c.id]; return (
          <button class="groupitem" key={c.id} onClick={() => setPicked({ ...picked, [c.id]: !on })} aria-pressed={on}>
            <span class={'check' + (on ? ' on' : '')}>{on && <IconCheck />}</span>
            <div class="grow" style={{ textAlign: 'left' }}><div class="t">{c.meaning || '—'}</div><div class="s">{c.freq.toLocaleString('ms-MY')}× dalam Al-Quran</div></div>
            <span class="ar" lang="ar">{c.lemma}</span>
          </button>
        ); })}
      </div>
      <div class="actions"><div class="inner" style={{ gridTemplateColumns: '1fr' }}>
        <button class="btn btn-accent" onClick={start}>Mula belajar<span class="arrow"><IconArrow /></span></button>
      </div></div>
    </main>
  );
}
