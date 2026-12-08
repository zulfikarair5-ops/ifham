// "Tafsir Jalalain" toggle shown under an ayah's Malay translation: reveals the Arabic
// commentary of al-Jalalayn for that ayah (loaded per surah, only when opened).
import { useEffect, useState } from 'preact/hooks';
import { loadTafsir } from './data';
import { IconDown } from './ui';

function Body({ text }: { text: string }) {
  // Quran words quoted by the commentators are wrapped in ﴿ ﴾: show them in the accent colour instead
  const parts = text.split(/﴿([^﴾]*)﴾/);
  return <>{parts.map((p, i) => (i % 2 ? <q key={i}>{p}</q> : p))}</>;
}

export function Jalalain({ s, a }: { s: number; a: number /* 1-based */ }) {
  const [on, setOn] = useState(false);
  const [text, setText] = useState<string | null | undefined>(undefined); // undefined = loading, null = failed
  useEffect(() => {
    if (!on || text !== undefined) return;
    let live = true;
    loadTafsir(s).then((t) => live && setText(t[a - 1] ?? ''), () => live && setText(null));
    return () => { live = false; };
  }, [on, s, a]);
  useEffect(() => { setOn(false); setText(undefined); }, [s, a]);
  const toggle = (e: Event) => { e.preventDefault(); e.stopPropagation(); setOn(!on); if (!on && text === null) setText(undefined); };
  return (
    <div class="tafsir">
      <button class={'tafsir-btn' + (on ? ' on' : '')} onClick={toggle} aria-expanded={on}>
        <span>Tafsir Jalalain</span><span class={'chev' + (on ? ' up' : '')}><IconDown /></span>
      </button>
      {on && (
        <div class="tafsir-body">
          {text === undefined && <div class="skel" style={{ height: '64px' }} />}
          {text === null && <div class="foot muted">Tafsir tidak dapat dimuat. Semak sambungan internet dan cuba lagi.</div>}
          {text === '' && <div class="foot muted">Tafsir Jalalain tiada huraian khusus untuk ayat ini.</div>}
          {text && <p class="tafsir-ar" lang="ar" dir="rtl"><Body text={text} /></p>}
          {text && <div class="tafsir-src">Tafsir al-Jalalayn · al-Mahalli &amp; al-Suyuti</div>}
        </div>
      )}
    </div>
  );
}
