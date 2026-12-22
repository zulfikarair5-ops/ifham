import { useEffect, useLayoutEffect, useState } from 'preact/hooks';
import { effect, signal } from '@preact/signals';
import { loadCore, loadCoverage, applyEdits } from './data';
import { state, migrate } from './store';
import { maintain } from './offline';
import { route, go, Nav, Toast, Dialog, Skeleton, applyScroll } from './ui';
import { Home } from './screens/Home';
import { CardScreen, SessionDone } from './screens/Card';
import { Progress } from './screens/Progress';
import { Portion } from './screens/Portion';
import { Settings, Sources } from './screens/Settings';
import { Onboarding } from './screens/Onboarding';
import { Reader } from './screens/Read';

// 'system' follows the phone's appearance and updates live when it changes
const darkMq = window.matchMedia('(prefers-color-scheme: dark)');
const sysDark = signal(darkMq.matches);
darkMq.addEventListener('change', (e) => (sysDark.value = e.matches));

// iOS 26 home-screen apps tint the status bar from the page background, not
// from what is drawn under it. Screens whose top is dark (splash, Home hero)
// switch the page background to dark so the status bar has no light haze.
const topDark = signal(false);
function syncTop(t = document.documentElement.dataset.theme) {
  const dark = topDark.value || !!document.getElementById('splash');
  document.documentElement.classList.toggle('top-dark', dark);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark || t !== 'light' ? '#0B0B0C' : '#F2F2F4');
}
window.addEventListener('ifham:splashdone', () => syncTop());

effect(() => {
  const s = state.value;
  applyEdits(s.edits);
  const t = s.theme === 'system' ? (sysDark.value ? 'dark' : 'light') : s.theme;
  document.documentElement.dataset.theme = t;
  document.documentElement.style.setProperty('--ar-scale', String(s.arabicScale));
  topDark.value; // re-run when the top of the screen changes between dark and light
  syncTop(t);
});

// old links → new structure
const LEGACY: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^\/(akar|faham|perkataan)/, () => '/kemajuan?t=faham'],
  [/^\/baca\/?(\?t=faham)?$/, (m) => (m[1] ? '/kemajuan?t=faham' : '/kemajuan?t=surah')],
  [/^\/kemajuan\/(juz|surah)\/(\d+)/, (m) => `/baca/${m[1]}/${m[2]}`],
];

export function App() {
  const [ready, setReady] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => {
    loadCore()
      
      .then(async (ix) => { migrate(ix); applyEdits(state.value.edits); if (state.value.focus) await loadCoverage(); setReady(true); setTimeout(() => maintain().catch(() => {}), 4000); })
      .catch((e) => setErr(String(e)));
  }, []);
  const r = route.value;
  useLayoutEffect(() => { if (ready) applyScroll(); }, [r, ready]);

  if (err) return <div class="app"><div class="empty"><b>Gagal memuat data</b><div>Sila sambung ke internet dan cuba lagi.</div><button class="btn btn-accent btn-sm" style={{ marginTop: '16px' }} onClick={() => location.reload()}>Cuba lagi</button></div></div>;
  if (!ready) return <div class="app"><div class="largetitle"><div class="skel" style={{ width: '50%', height: '40px' }} /></div><Skeleton rows={5} /></div>;
  if (!state.value.onboarded) return <Onboarding />;

  for (const [re, to] of LEGACY) { const m = r.match(re); if (m) { go(to(m), true); return null; } }

  let screen, nav = true;
  let m;
  if ((m = r.match(/^\/kad\/(\w+)/))) { screen = <CardScreen id={m[1]} seq={r.includes('s=1')} re={r.includes('r=1')} key={m[1]} />; nav = false; }
  else if (r.startsWith('/sesi')) { screen = <SessionDone />; nav = false; }
  else if ((m = r.match(/^\/baca\/(juz|surah)\/(\d+)/))) screen = <Portion kind={m[1] as any} n={+m[2]} key={r} />;
  else if ((m = r.match(/^\/baca\/(\d+)/))) { screen = <Reader n={+m[1]} key={r} />; nav = false; }
  else if (r.startsWith('/kemajuan')) screen = <Progress />;
  else if (r.startsWith('/tetapan/sumber')) screen = <Sources />;
  else if (r.startsWith('/tetapan')) screen = <Settings />;
  else screen = <Home />;
  topDark.value = screen.type === Home;
  return (
    <>
      <main class={'app' + (nav ? '' : ' no-nav') + (r.match(/^\/baca\/\d/) ? ' fullscreen' : '')}>{screen}</main>
      {nav && <Nav />}
      <Toast />
      <Dialog />
    </>
  );
}
