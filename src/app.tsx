import { useEffect, useLayoutEffect, useState } from 'preact/hooks';
import { effect } from '@preact/signals';
import { loadCore, loadCoverage, applyEdits } from './data';
import { state } from './store';
import { route, go, Nav, Toast, Dialog, Skeleton, applyScroll } from './ui';
import { Home } from './screens/Home';
import { CardScreen, SessionDone } from './screens/Card';
import { Words } from './screens/Words';
import { Progress } from './screens/Progress';
import { Portion } from './screens/Portion';
import { Settings, Sources } from './screens/Settings';
import { Onboarding } from './screens/Onboarding';
import { Reader, ReadList } from './screens/Read';

effect(() => {
  const s = state.value;
  applyEdits(s.edits);
  document.documentElement.dataset.theme = s.theme;
  document.documentElement.style.setProperty('--ar-scale', String(s.arabicScale));
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', s.theme === 'light' ? '#F2F2F4' : '#0B0B0C');
});

// old links → new structure
const LEGACY: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^\/akar/, () => '/perkataan'],
  [/^\/faham/, () => '/perkataan?t=faham'],
  [/^\/kemajuan\/(juz|surah)\/(\d+)/, (m) => `/baca/${m[1]}/${m[2]}`],
];

export function App() {
  const [ready, setReady] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => {
    loadCore()
      .then(async () => { applyEdits(state.value.edits); if (state.value.focus) await loadCoverage(); setReady(true); })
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
  if ((m = r.match(/^\/kad\/(\w+)/))) { screen = <CardScreen id={m[1]} seq={r.includes('s=1')} key={m[1]} />; nav = false; }
  else if (r.startsWith('/sesi')) { screen = <SessionDone />; nav = false; }
  else if (r.startsWith('/perkataan')) screen = <Words />;
  else if ((m = r.match(/^\/baca\/(juz|surah)\/(\d+)/))) screen = <Portion kind={m[1] as any} n={+m[2]} key={r} />;
  else if ((m = r.match(/^\/baca\/(\d+)/))) { screen = <Reader n={+m[1]} key={r} />; nav = false; }
  else if (r.startsWith('/baca')) screen = <ReadList />;
  else if (r.startsWith('/kemajuan')) screen = <Progress />;
  else if (r.startsWith('/tetapan/sumber')) screen = <Sources />;
  else if (r.startsWith('/tetapan')) screen = <Settings />;
  else screen = <Home />;
  return (
    <>
      <main class={'app' + (nav ? '' : ' no-nav') + (r.match(/^\/baca\/\d/) ? ' fullscreen' : '')}>{screen}</main>
      {nav && <Nav />}
      <Toast />
      <Dialog />
    </>
  );
}
