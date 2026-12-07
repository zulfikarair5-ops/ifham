import { useState } from 'preact/hooks';
import { idx, downloadAll } from '../data';
import { state, save, exportJSON, importJSON, resetAll, knownCount } from '../store';
import { go, back, TopBar, toast, IconArrow } from '../ui';
import { fmt } from '../logic';

export function Settings() {
  const s = state.value;
  const [dl, setDl] = useState<string>('');
  const doExport = async () => {
    const text = exportJSON();
    const name = `ifham-sandaran-${new Date().toISOString().slice(0, 10)}.json`;
    const file = new File([text], name, { type: 'application/json' });
    try {
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: 'Sandaran Ifham' });
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
      save({ lastExportKnown: knownCount.value });
      toast('Sandaran disediakan');
    } catch (e: any) { if (e?.name !== 'AbortError') toast('Eksport gagal'); }
  };
  const doImport = () => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'application/json,.json';
    i.onchange = async () => { const f = i.files?.[0]; if (!f) return; try { importJSON(await f.text()); toast('Kemajuan dipulihkan'); } catch (e: any) { toast(e.message || 'Fail tidak sah'); } };
    i.click();
  };
  const doReset = () => { if (confirm('Padam semua kemajuan dalam peranti ini? Eksport sandaran dahulu jika perlu.')) { resetAll(); toast('Kemajuan dipadam'); go('/'); } };
  const doDownload = async () => { setDl('0%'); await downloadAll((d, t) => setDl(Math.round((d / t) * 100) + '%')); setDl('siap'); toast('Semua data tersedia tanpa internet'); };

  return (
    <div class="stack" style={{ gap: '14px' }}>
      <div class="topbar"><div class="title" style={{ fontSize: '30px' }}>Tetapan</div></div>

      <div class="panel">
        <div class="row"><b class="grow">Saiz tulisan Arab</b><span class="muted" style={{ fontWeight: 700 }}>{Math.round(s.arabicScale * 100)}%</span></div>
        <div class="ar center" lang="ar" style={{ fontSize: `calc(40px * ${s.arabicScale})`, lineHeight: 1.9, margin: '6px 0' }}>عَلِمَ</div>
        <input type="range" min="0.8" max="1.6" step="0.1" value={s.arabicScale} onInput={(e) => save({ arabicScale: +(e.target as HTMLInputElement).value })} aria-label="Saiz tulisan Arab" />
      </div>

      <div class="panel row">
        <b class="grow">Tema</b>
        <div class="seg" style={{ background: 'var(--surface-2)' }}>
          <button class={s.theme === 'dark' ? 'on' : ''} onClick={() => save({ theme: 'dark' })}>Gelap</button>
          <button class={s.theme === 'light' ? 'on' : ''} onClick={() => save({ theme: 'light' })}>Cerah</button>
        </div>
      </div>

      <div class="label" style={{ margin: '10px 4px 0' }}>Kemajuan</div>
      <div class="setgroup">
        <button class="setrow" onClick={doExport}><div class="grow" style={{ textAlign: 'left' }}><div class="t">Eksport kemajuan</div><div class="s">{fmt(knownCount.value)} perkataan · {Object.keys(s.edits).length} pembetulan makna</div></div><IconArrow size={20} /></button>
        <button class="setrow" onClick={doImport}><div class="grow" style={{ textAlign: 'left' }}><div class="t">Import kemajuan</div><div class="s">Pulihkan dari fail sandaran JSON</div></div><IconArrow size={20} /></button>
        <button class="setrow" onClick={() => save({ onboarded: false })}><div class="grow" style={{ textAlign: 'left' }}><div class="t">Tanda pantas perkataan biasa</div><div class="s">Buka semula skrin permulaan</div></div><IconArrow size={20} /></button>
        <button class="setrow" onClick={doReset}><div class="grow" style={{ textAlign: 'left' }}><div class="t" style={{ color: '#ff6b5b' }}>Set semula</div><div class="s">Padam semua kemajuan dalam peranti ini</div></div></button>
      </div>

      <div class="label" style={{ margin: '10px 4px 0' }}>Data</div>
      <div class="setgroup">
        <button class="setrow" onClick={doDownload} disabled={!!dl && dl !== 'siap'}><div class="grow" style={{ textAlign: 'left' }}><div class="t">Muat turun semua untuk luar talian</div><div class="s">{dl ? `Kemajuan: ${dl}` : 'Kira-kira 12 MB'}</div></div><IconArrow size={20} /></button>
        <button class="setrow" onClick={() => go('/tetapan/sumber')}><div class="grow" style={{ textAlign: 'left' }}><div class="t">Sumber dan lesen</div><div class="s">Versi data {idx().version}</div></div><IconArrow size={20} /></button>
      </div>
    </div>
  );
}

export function Sources() {
  return (
    <div class="stack">
      <TopBar title="Sumber dan lesen" onBack={() => back('/tetapan')} />
      <div class="panel prose">
        <p><b>Teks Al-Quran (Uthmani)</b><br />Tanzil Quran Text (Uthmani, versi 1.1). Hak cipta © 2007–2026 Tanzil Project. Lesen Creative Commons Attribution 3.0. Teks disalin tanpa diubah; basmalah di awal surah dipaparkan sebagai tajuk, bukan sebahagian ayat 1. Semak kemas kini di <a href="https://tanzil.net" target="_blank" rel="noopener">tanzil.net</a>.</p>
        <p><b>Morfologi (akar, lemma, jenis kata, sarf)</b><br />The Quranic Arabic Corpus v0.4, Kais Dukes, University of Leeds (<a href="https://corpus.quran.com" target="_blank" rel="noopener">corpus.quran.com</a>), lesen GNU GPL, melalui fork berbahasa Arab <a href="https://github.com/mustafa0x/quran-morphology" target="_blank" rel="noopener">mustafa0x/quran-morphology</a>. Data terbitan dalam app ini dikongsi di bawah GPL yang sama.</p>
        <p><b>Terjemahan ayat</b><br />Tafsir Pimpinan Ar-Rahman kepada Pengertian Al-Quran, Abdullah Muhammad Basmeih, terbitan Jabatan Kemajuan Islam Malaysia (JAKIM), seperti yang diedarkan oleh Tanzil. Teks terjemahan tidak diubah.</p>
        <p><b>Makna perkataan</b><br />Makna Melayu setiap perkataan didraf berpandukan terjemahan Basmeih (JAKIM) dan disemak secara berperingkat. Status: <span class="tag draft">draf</span> ({fmt(idx().cards.filter((c) => c.draft).length)} perkataan belum disemak). Guna butang pensel pada kad untuk membetulkan makna; pembetulan anda ikut dieksport.</p>
        <p><b>Fon</b><br />Amiri Quran (SIL Open Font License) dan Plus Jakarta Sans (SIL Open Font License).</p>
        <p class="muted">Ifham tidak menghantar sebarang data keluar dari peranti anda. Tiada analitik, tiada kuki pihak ketiga.</p>
      </div>
    </div>
  );
}
