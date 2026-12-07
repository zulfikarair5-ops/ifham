import { signal } from '@preact/signals';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';

// ---------- router (hash) with per-entry scroll restoration ----------
export const route = signal(location.hash.slice(1) || '/');
const scrollMem = new Map<string, number>();
let seq = 0;
const entryKey = () => (history.state && history.state.k) as string | undefined;
if (!entryKey()) history.replaceState({ k: 'e' + Date.now() + '-' + seq++ }, '');
let pendingScroll = 0;
addEventListener('hashchange', () => {
  let k = entryKey();
  if (k) pendingScroll = scrollMem.get(k) || 0; // back / forward: restore
  else { k = 'e' + Date.now() + '-' + seq++; history.replaceState({ k }, ''); pendingScroll = 0; }
  route.value = location.hash.slice(1) || '/';
});
addEventListener('scroll', () => { const k = entryKey(); if (k) scrollMem.set(k, window.scrollY); }, { passive: true });
/** call after the new screen has rendered */
export const applyScroll = () => { const y = pendingScroll; window.scrollTo(0, y); if (y) requestAnimationFrame(() => window.scrollTo(0, y)); };
export const go = (path: string, replace = false) => { if (replace) location.replace('#' + path); else location.hash = path; };
export const back = (fallback = '/') => { if (history.length > 1) history.back(); else go(fallback); };

// ---------- toast (with optional action) ----------
export const toastMsg = signal('');
export const toastAction = signal<null | { label: string; run: () => void }>(null);
let tt: any;
export const toast = (m: string, action?: { label: string; run: () => void }) => {
  toastMsg.value = m; toastAction.value = action || null; clearTimeout(tt);
  tt = setTimeout(() => { toastMsg.value = ''; toastAction.value = null; }, action ? 4000 : 2200);
};
export function Toast() {
  if (!toastMsg.value) return null;
  const a = toastAction.value;
  return (
    <div class="toast" role="status">
      <span>{toastMsg.value}</span>
      {a && <button onClick={() => { toastMsg.value = ''; toastAction.value = null; a.run(); }}>{a.label}</button>}
    </div>
  );
}

// ---------- confirm dialog (iOS-style action sheet) ----------
export const dialog = signal<null | { title: string; message?: string; confirm: string; destructive?: boolean; run: () => void }>(null);
export const ask = (d: NonNullable<typeof dialog.value>) => { dialog.value = d; };
export function Dialog() {
  const d = dialog.value; if (!d) return null;
  const close = () => (dialog.value = null);
  return (
    <div class="sheet-bg" onClick={close}>
      <div class="actionsheet" onClick={(e) => e.stopPropagation()} role="alertdialog" aria-label={d.title}>
        <div class="as-group">
          <div class="as-head"><b>{d.title}</b>{d.message && <span>{d.message}</span>}</div>
          <button class={d.destructive ? 'danger' : ''} onClick={() => { close(); d.run(); }}>{d.confirm}</button>
        </div>
        <div class="as-group"><button class="cancel" onClick={close}>Batal</button></div>
      </div>
    </div>
  );
}

// ---------- bottom sheet with grabber + drag to dismiss ----------
export function Sheet({ onClose, children, label }: { onClose: () => void; children: ComponentChildren; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; dy: number } | null>(null);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const start = (e: TouchEvent) => { drag.current = { y: e.touches[0].clientY, dy: 0 }; };
  const move = (e: TouchEvent) => { const d = drag.current; if (!d || !ref.current) return; d.dy = Math.max(0, e.touches[0].clientY - d.y); ref.current.style.transform = `translateY(${d.dy}px)`; };
  const end = () => { const d = drag.current; drag.current = null; const el = ref.current; if (!d || !el) return; if (d.dy > 90) onClose(); else { el.style.transition = 'transform .2s'; el.style.transform = ''; setTimeout(() => (el.style.transition = ''), 220); } };
  return (
    <div class="sheet-bg" onClick={onClose}>
      <div class="sheet stack" ref={ref} role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()}>
        <div class="grabber" onTouchStart={start} onTouchMove={move} onTouchEnd={end} aria-hidden="true"><i /></div>
        {children}
      </div>
    </div>
  );
}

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
export const IconChevron = I(<path d="m9 6 6 6-6 6" />);
export const IconDown = I(<path d="m6 9 6 6 6-6" />);
export const IconFilter = I(<><path d="M4 6h16" /><path d="M7 12h10" /><path d="M10 18h4" /></>);
export const IconMore = I(<><circle cx="5" cy="12" r="1.2" /><circle cx="12" cy="12" r="1.2" /><circle cx="19" cy="12" r="1.2" /></>);
export const IconUndo = I(<><path d="M9 14 4 9l5-5" /><path d="M4 9h11a5 5 0 0 1 0 10h-3" /></>);

const TABS: [string, string, any, RegExp][] = [
  ['/', 'Hari ini', IconHome, /^\/(tetapan)?($|\/)/],
  ['/perkataan', 'Perkataan', IconCards, /^\/perkataan/],
  ['/baca', 'Baca', IconBook, /^\/baca/],
  ['/kemajuan', 'Kemajuan', IconChart, /^\/kemajuan/],
];
export function Nav() {
  const r = route.value;
  return (
    <nav class="nav" aria-label="Navigasi utama">
      {TABS.map(([p, l, Ic, re]) => {
        const on = p === '/' ? r === '/' || r.startsWith('/tetapan') : re.test(r);
        return <a href={'#' + p} class={on ? 'on' : ''} aria-current={on ? 'page' : undefined}><Ic /><span>{l}</span></a>;
      })}
    </nav>
  );
}

/** large title (tab root screens) */
export function LargeTitle({ title, sub, right }: { title: string; sub?: string; right?: ComponentChildren }) {
  return (
    <header class="largetitle">
      <div class="row"><h1 class="grow">{title}</h1>{right}</div>
      {sub && <div class="sub">{sub}</div>}
    </header>
  );
}

/** grouped list row */
export function Row({ href, onClick, title, sub, right, chevron = true, danger }: { href?: string; onClick?: () => void; title: ComponentChildren; sub?: ComponentChildren; right?: ComponentChildren; chevron?: boolean; danger?: boolean }) {
  const inner = (<><div class="grow"><div class={'t' + (danger ? ' danger' : '')}>{title}</div>{sub && <div class="s">{sub}</div>}</div>{right}{chevron && <span class="chev"><IconChevron /></span>}</>);
  return href ? <a class="lrow" href={href}>{inner}</a> : <button class="lrow" onClick={onClick}>{inner}</button>;
}

/** segmented control */
export function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div class="seg" role="tablist" aria-label={label}>
      {options.map(([v, l]) => <button role="tab" aria-selected={v === value} class={v === value ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>)}
    </div>
  );
}

export function Skeleton({ rows = 6 }: { rows?: number }) {
  return <div class="stack" aria-busy="true" aria-label="Memuat">{Array.from({ length: rows }, (_, i) => <div class="skel" key={i} />)}</div>;
}

export function Empty({ title, children }: { title: string; children?: ComponentChildren }) {
  return <div class="empty"><b>{title}</b>{children && <div>{children}</div>}</div>;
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
