import { idx } from '../data';
import { state, knownCount } from '../store';
import { coveragePct, nextCard, fmt, pct, catProgress, todayCount } from '../logic';
import { go, Bar, IconArrow } from '../ui';

const greet = () => { const h = new Date().getHours(); return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat tengah hari' : h < 19 ? 'Selamat petang' : 'Selamat malam'; };

export function Home() {
  const ix = idx();
  const next = nextCard(state.value.cursor);
  const cov = coveragePct.value;
  const kc = knownCount.value;
  const today = todayCount(state.value.known);
  const cp = catProgress();
  const needExport = kc - state.value.lastExportKnown >= 100;
  return (
    <div class="stack" style={{ gap: '14px' }}>
      <div style={{ padding: '18px 4px 6px' }}>
        <div class="hello">{greet()}</div>
        <div class="display">{pct(cov)}<small>%</small></div>
        <div style={{ fontWeight: 700, fontSize: '17px' }}>perkataan dalam Al-Quran kini anda fahami</div>
      </div>
      <div class="panel" style={{ padding: '16px 18px' }}>
        <Bar value={cov} />
        <div class="row" style={{ marginTop: '10px', fontSize: '13px', fontWeight: 600 }}>
          <span class="muted grow">{fmt(Math.round((cov / 100) * ix.total))} / {fmt(ix.total)} kemunculan</span>
          <span class="muted">{fmt(kc)} perkataan</span>
        </div>
      </div>

      {next ? (
        <button class="continue" onClick={() => go(`/kad/${next.id}?s=1`)} aria-label={`Sambung ke kad ${next.order}`}>
          <div class="grow" style={{ textAlign: 'left' }}>
            <div style={{ fontWeight: 800, fontSize: '19px' }}>Sambung</div>
            <div style={{ fontSize: '13px', fontWeight: 600, opacity: 0.6 }}>Kad {fmt(next.order)} · {next.meaning || '…'}</div>
          </div>
          <span class="ar" lang="ar">{next.lemma}</span>
          <span class="round accent" style={{ background: 'var(--on-accent)', color: 'var(--accent)' }}><IconArrow /></span>
        </button>
      ) : (
        <div class="panel accent"><b>Alhamdulillah!</b> Semua kad dalam kategori pilihan sudah ditanda faham.</div>
      )}

      <div class="stat-grid">
        <div class="panel stat">
          <div class="label">Perkataan difahami</div>
          <div class="n">{fmt(kc)}</div>
          <div class="muted" style={{ fontSize: '13px', fontWeight: 600 }}>daripada {fmt(ix.cards.length)}</div>
        </div>
        <div class="panel stat accent">
          <div class="label" style={{ color: 'inherit', opacity: 0.6 }}>Hari ini</div>
          <div class="n">{fmt(today)}</div>
          <div style={{ fontSize: '13px', fontWeight: 600, opacity: 0.6 }}>perkataan baharu</div>
        </div>
      </div>

      <div class="panel stack" style={{ gap: '14px' }}>
        <div class="label">Ikut kategori</div>
        {ix.cats.map((c) => { const p = cp[c.id]; const v = p ? (p.occKnown / p.occ) * 100 : 0; return (
          <div key={c.id}>
            <div class="row" style={{ fontSize: '14px', fontWeight: 700, marginBottom: '6px' }}><span class="grow">{c.ms}</span><span>{pct(v)}%</span></div>
            <Bar value={v} />
          </div>
        ); })}
      </div>

      {needExport && (
        <button class="panel light row" onClick={() => go('/tetapan')} style={{ textAlign: 'left' }}>
          <div class="grow"><b>Simpan sandaran</b><div style={{ fontSize: '13px', opacity: 0.7 }}>{fmt(kc - state.value.lastExportKnown)} perkataan baharu sejak eksport terakhir.</div></div>
          <IconArrow size={22} />
        </button>
      )}
    </div>
  );
}
