import { signal } from '@preact/signals';
import type { ComponentChildren } from 'preact';

// ---------- router (hash) ----------
export const route = signal(location.hash.slice(1) || '/');
addEventListener('hashchange', () => { route.value = location.hash.slice(1) || '/'; window.scrollTo(0, 0); });
export const go = (path: string, replace = false) => { if (replace) location.replace('#' + path); else location.hash = path; };
export const back = (fallback = '/') => { if (history.length > 1) history.back(); else go(fallback); };

// ---------- toast ----------
export const toastMsg = signal('');
let tt: any;
export const toast = (m: string) => { toastMsg.value = m; clearTimeout(tt); tt = setTimeout(() => (toastMsg.value = ''), 2200); };

// ---------- icons ----------
const I = (d: ComponentChildren) => (p: { size?: number }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" width={p.size} height={p.size} aria-hidden="true">{d}</svg>
);
export const IconHome = I(<><path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4v-5h-6v5H5a1 1 0 0 1-1-1z" /></>);
export const IconCards = I(<><rect x="4" y="5" width="13" height="15" rx="3" /><path d="M8 3h9a3 3 0 0 1 3 3v11" /></>);
export const IconChart = I(<><path d="M5 20V11" /><path d="M12 20V4" /><path d="M19 20v-6" /></>);
export const IconGear = I(<><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" /></>);
export const IconArrow = I(<><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>);
export const IconBack = I(<><path d="M19 12H5" /><path d="m11 6-6 6 6 6" /></>);
export const IconCheck = I(<path d="m5 12.5 4.5 4.5L19 7.5" />);
export const IconSearch = I(<><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4-4" /></>);
export const IconBook = I(<><path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5z" /><path d="M12 6.5v13" /></>);
export const IconEdit = I(<><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></>);
export const IconX = I(<><path d="M6 6l12 12M18 6 6 18" /></>);
export const IconFlag = I(<><path d="M5 21V4" /><path d="M5 4h11l-2 4 2 4H5" /></>);
export const IconSkip = I(<><path d="m6 6 6 6-6 6" /><path d="m13 6 6 6-6 6" /></>);
export const IconUndo = I(<><path d="M9 14 4 9l5-5" /><path d="M4 9h11a5 5 0 0 1 0 10h-3" /></>);

export function Nav() {
  const r = route.value;
  const items: [string, string, any][] = [['/', 'Utama', IconHome], ['/akar', 'Belajar', IconCards], ['/baca', 'Baca', IconBook], ['/kemajuan', 'Kemajuan', IconChart], ['/tetapan', 'Tetapan', IconGear]];
  return (
    <nav class="nav" aria-label="Navigasi utama">
      {items.map(([p, l, Ic]) => {
        const on = p === '/' ? r === '/' : r.startsWith(p);
        return <a href={'#' + p} class={on ? 'on' : ''} aria-label={l} aria-current={on ? 'page' : undefined}><Ic /></a>;
      })}
    </nav>
  );
}

export function TopBar(p: { title?: string; onBack?: () => void; right?: ComponentChildren }) {
  return (
    <div class="topbar">
      {p.onBack && <button class="round" onClick={p.onBack} aria-label="Kembali"><IconBack /></button>}
      <div class="title">{p.title}</div>
      {p.right}
    </div>
  );
}

export function Ring({ value, size = 44 }: { value: number; size?: number }) {
  const r = 18, c = 2 * Math.PI * r, v = Math.max(0, Math.min(1, value));
  return (
    <svg class="ring" viewBox="0 0 44 44" width={size} height={size} aria-hidden="true">
      <circle cx="22" cy="22" r={r} fill="none" stroke="var(--surface-2)" stroke-width="6" />
      <circle cx="22" cy="22" r={r} fill="none" stroke="var(--accent)" stroke-width="6" stroke-linecap="round" stroke-dasharray={`${c * v} ${c}`} transform="rotate(-90 22 22)" />
    </svg>
  );
}

export const Bar = ({ value }: { value: number }) => <div class="bar"><i style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>;
