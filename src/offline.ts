// Offline copies. Files go straight into the caches the service worker reads
// (see runtimeCaching in vite.config.ts), so a finished download is really stored.
import { signal } from '@preact/signals';
import { idx, groupsInOrder } from './data';
import { state, save } from './store';

const B = import.meta.env.BASE_URL, D = B + 'data';
const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
export type Pack = 'data' | 'mushaf';
const CACHE: Record<Pack, string> = { data: 'ifham-data', mushaf: 'ifham-mushaf' };
export const packVersion = (p: Pack) => (p === 'data' ? idx().version : idx().mushafVersion);
const files = (p: Pack) => {
  const v = '?v=' + packVersion(p);
  return p === 'data'
    ? [...groupsInOrder().map((g) => `${D}/roots/${g}.json${v}`), `${D}/tafsir-ms/index.json${v}`, ...range(114).flatMap((n) => ['ayat', 'tafsir', 'tafsir-ms'].map((d) => `${D}/${d}/${n}.json${v}`))]
    : range(604).flatMap((n) => [`${D}/mushaf/p${n}.json${v}`, `${B}fonts/qpc-v1/p${n}.woff2`]);
};
/** percent while a pack is downloading, null when idle */
export const progress = { data: signal<number | null>(null), mushaf: signal<number | null>(null) };
export const isReady = (p: Pack) => state.value.offline[p] === packVersion(p);

/** Store every file of a pack; returns how many could not be stored (0 = complete). */
export async function download(p: Pack): Promise<number> {
  if (progress[p].value !== null) return 0;
  progress[p].value = 0;
  let failed = 0;
  try {
    const cache = await caches.open(CACHE[p]);
    const have = new Set((await cache.keys()).map((r) => r.url));
    const all = files(p), queue = all.filter((f) => !have.has(new URL(f, location.href).href));
    let done = all.length - queue.length;
    const worker = async () => {
      for (let f = queue.shift(); f; f = queue.shift()) {
        try { const r = await fetch(f); if (!r.ok) throw new Error(String(r.status)); if (!(await cache.match(f))) await cache.put(f, r); } catch { failed++; }
        progress[p].value = Math.floor((++done / all.length) * 100);
      }
    };
    await Promise.all(range(6).map(worker));
    if (!failed) save({ offline: { ...state.value.offline, [p]: packVersion(p) } });
  } catch { failed ||= 1; } finally { progress[p].value = null; }
  return failed;
}

/** On start: drop files of older data versions, then refresh packs the user had downloaded. */
export async function maintain() {
  if (!('caches' in window)) return;
  for (const p of ['data', 'mushaf'] as Pack[]) {
    const cache = await caches.open(CACHE[p]);
    for (const r of await cache.keys()) { const v = new URL(r.url).searchParams.get('v'); if (r.url.includes('/data/') && v !== packVersion(p)) await cache.delete(r); }
    if (state.value.offline[p] && !isReady(p) && navigator.onLine) await download(p);
  }
}
