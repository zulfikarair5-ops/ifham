import { useEffect, useState } from 'preact/hooks';
import { effect } from '@preact/signals';
import { loadCore, loadCoverage, applyEdits } from './data';
import { state } from './store';
import { route, Nav, toastMsg } from './ui';
import { Home } from './screens/Home';
import { CardScreen } from './screens/Card';
import { Roots } from './screens/Roots';
import { Progress, Portion } from './screens/Progress';
import { Settings, Sources } from './screens/Settings';
import { Onboarding } from './screens/Onboarding';
import { Reader, ReadList } from './screens/Read';
import { KnownList } from './screens/Known';

effect(() => {
  const s = state.value;
  applyEdits(s.edits);
  document.documentElement.dataset.theme = s.theme;
  document.documentElement.style.setProperty('--ar-scale', String(s.arabicScale));
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', s.theme === 'light' ? '#E8E8EA' : '#0B0B0C');
});

export function App() {
  const [ready, setReady] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => {
    loadCore()
      .then(async () => { applyEdits(state.value.edits); if (state.value.focus) await loadCoverage(); setReady(true); })
      .catch((e) => setErr(String(e)));
  }, []);
  if (err) return <div class="app"><p>Gagal memuat data. Sila sambung ke internet dan cuba lagi.</p><p class="muted">{err}</p></div>;
  if (!ready) return <div class="app" />;
  if (!state.value.onboarded) return <Onboarding />;

  const r = route.value;
  let screen, nav = true;
  let m;
  if ((m = r.match(/^\/kad\/(\w+)/))) { screen = <CardScreen id={m[1]} seq={r.includes('s=1')} key={m[1]} />; nav = false; }
  else if (r.startsWith('/akar')) screen = <Roots />;
  else if ((m = r.match(/^\/baca\/(\d+)/))) { screen = <Reader n={+m[1]} key={m[1]} />; }
  else if (r.startsWith('/baca')) screen = <ReadList />;
  else if (r.startsWith('/faham')) screen = <KnownList />;
  else if ((m = r.match(/^\/kemajuan\/(juz|surah)\/(\d+)/))) screen = <Portion kind={m[1] as any} n={+m[2]} />;
  else if (r.startsWith('/kemajuan')) screen = <Progress />;
  else if (r.startsWith('/tetapan/sumber')) screen = <Sources />;
  else if (r.startsWith('/tetapan')) screen = <Settings />;
  else screen = <Home />;
  return (
    <>
      <main class={'app' + (nav ? '' : ' no-nav')}>{screen}</main>
      {nav && <Nav />}
      {toastMsg.value && <div class="toast" role="status">{toastMsg.value}</div>}
    </>
  );
}
