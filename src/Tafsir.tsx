// "Tafsir Jalalain" toggle shown under an ayah's Malay translation: reveals the Arabic
// commentary of al-Jalalayn for that ayah (loaded per surah, only when opened).
import { useEffect, useState } from 'preact/hooks';
import { loadTafsir, loadTafsirMs } from './data';
import { IconDown } from './ui';

function Body({ text }: { text: string }) {
  // Quran words quoted by the commentators are wrapped in ﴿ ﴾: show them in plain round brackets
  return <>{text.replace(/﴿\s*([^﴾]*?)\s*﴾/g, '($1)')}</>;
}

// Ayat whose commentary carries a report that hadith scholars reject. The book's text stays as it is; the reader is told.
const GHARANIQ = 'Kisah «al-gharaniq» dalam huraian ini ditolak ulama hadis: Ibn Khuzaimah menyatakan ia rekaan golongan zindik, al-Baihaqi menyatakan ia tidak sabit dari segi riwayat, dan Ibn Kathir menyatakan semua jalannya mursal tanpa sanad yang sahih. Teks kitab dikekalkan seperti asal.';
const NOTES: Record<string, string> = { '22:52': GHARANIQ, '22:53': GHARANIQ };

export function Jalalain({ s, a }: { s: number; a: number /* 1-based */ }) {
  const [on, setOn] = useState(false);
  const [text, setText] = useState<string | null | undefined>(undefined); // undefined = loading, null = failed
  useEffect(() => {
    if (!on || text !== undefined) return;
    let live = true;
    loadTafsir(s).then((t) => live && setText(t[a - 1] ?? ''), () => live && setText(null));
    return () => { live = false; };
  }, [on, s, a]);
  const [ms, setMs] = useState<string>(''); // Malay draft for this ayah ('' = none)
  const [showMs, setShowMs] = useState(false);
  useEffect(() => {
    if (!on) return;
    let live = true;
    loadTafsirMs(s).then((t) => live && setMs((t && t[a - 1]) || ''), () => {});
    return () => { live = false; };
  }, [on, s, a]);
  useEffect(() => { setOn(false); setText(undefined); setMs(''); setShowMs(false); }, [s, a]);
  const toggleMs = (e: Event) => { e.preventDefault(); e.stopPropagation(); setShowMs(!showMs); };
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
          {text && NOTES[`${s}:${a}`] && (
            <div class="tafsir-note" role="note">
              <b>Perhatian</b> {NOTES[`${s}:${a}`]} <a href="https://shamela.ws/book/37458/5815" target="_blank" rel="noopener">Rujukan: Fath al-Bayan 9/68</a>
            </div>
          )}
          {text && <p class="tafsir-ar" lang="ar" dir="rtl"><Body text={text} /></p>}
          {text && <div class="tafsir-src">Tafsir al-Jalalayn · al-Mahalli &amp; al-Suyuti</div>}
          {text && ms && (
            <>
              <button class={'tafsir-btn tafsir-ms-btn' + (showMs ? ' on' : '')} onClick={toggleMs} aria-expanded={showMs}>
                <span>Terjemah ke Bahasa Melayu</span><span class={'chev' + (showMs ? ' up' : '')}><IconDown /></span>
              </button>
              {showMs && (
                <div class="tafsir-ms">
                  <p lang="ms">{ms}</p>
                  <div class="tafsir-src">Terjemahan tidak rasmi (draf Claude). Semak dengan guru atau terjemahan bercetak.</div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
