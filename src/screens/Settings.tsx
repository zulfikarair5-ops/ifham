import { useState } from 'preact/hooks';
import { idx, downloadAll } from '../data';
import { state, save, exportJSON, importJSON, resetAll, knownCount } from '../store';
import { go, back, TopBar, LargeTitle, Row, Seg, ask, toast, IconCheck } from '../ui';
import type { CatId } from '../data';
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
    // iOS Safari: input mesti berada dalam DOM supaya 'change' sentiasa berlaku, dan
    // accept="application/json" menyebabkan fail sandaran kelabu (tak boleh dipilih) dalam app Fail.
    const i = document.createElement('input'); i.type = 'file';
    i.style.cssText = 'position:fixed;left:-9999px;opacity:0';
    document.body.appendChild(i);
    const done = () => setTimeout(() => i.remove(), 0);
    i.onchange = async () => {
      const f = i.files?.[0]; done(); if (!f) return;
      try { const n = importJSON(await f.text()); toast(`Kemajuan dipulihkan: ${fmt(n)} perkataan`); }
      catch (e: any) { toast(e?.message || 'Fail tidak sah'); }
    };
    i.addEventListener('cancel', done);
    i.click();
  };
  const doReset = () => ask({ title: 'Padam semua kemajuan?', message: `${fmt(knownCount.value)} perkataan yang ditanda faham dan pembetulan makna akan dipadam dari peranti ini. Tindakan ini tidak boleh dibuat asal.`, confirm: 'Padam semua', destructive: true, run: () => { resetAll(); toast('Kemajuan dipadam'); go('/'); } });
  const toggleCat = (id: CatId) => { const on = s.cats.includes(id); if (on && s.cats.length === 1) return toast('Pilih sekurang-kurangnya satu jenis'); save({ cats: on ? s.cats.filter((c) => c !== id) : [...s.cats, id] }); };
  const doDownload = async () => { if (dl && dl !== 'siap') return; setDl('0%'); await downloadAll((d, t) => setDl(Math.round((d / t) * 100) + '%')); setDl('siap'); toast('Semua data tersedia tanpa internet'); };

  return (
    <div class="stack">
      <LargeTitle title="Tetapan" />

      <div class="section">Paparan</div>
      <div class="panel">
        <div class="row"><span class="grow headline">Saiz tulisan Arab</span><span class="muted b">{Math.round(s.arabicScale * 100)}%</span></div>
        <div class="ar center" lang="ar" style={{ fontSize: `calc(40px * ${s.arabicScale})`, lineHeight: 1.9, margin: '6px 0' }}>عَلِمَ</div>
        <input type="range" min="0.8" max="1.6" step="0.1" value={s.arabicScale} onInput={(e) => save({ arabicScale: +(e.target as HTMLInputElement).value })} aria-label="Saiz tulisan Arab" />
      </div>
      <div class="panel row">
        <span class="grow headline">Tema</span>
        <Seg label="Tema" value={s.theme} onChange={(v) => save({ theme: v })} options={[['system', 'Ikut sistem'], ['dark', 'Gelap'], ['light', 'Cerah']]} />
      </div>

      <div class="section">Pembelajaran</div>
      <div class="foot muted" style={{ margin: '-6px 4px 0' }}>Jenis perkataan yang muncul dalam giliran kad.</div>
      <div class="group">
        {idx().cats.map((c) => { const on = s.cats.includes(c.id); return (
          <button class="lrow" key={c.id} onClick={() => toggleCat(c.id)} role="checkbox" aria-checked={on}>
            <span class="grow t">{c.ms}</span>
            <span class={'check' + (on ? ' on' : '')}>{on && <IconCheck />}</span>
          </button>
        ); })}
      </div>
      <div class="group">
        <Row onClick={() => save({ onboarded: false })} title="Tanda pantas perkataan biasa" sub="Pilih perkataan yang sudah anda tahu dari 50 teratas" />
      </div>

      <div class="section">Sandaran</div>
      <div class="group">
        <Row onClick={doExport} title="Eksport kemajuan" sub={`${fmt(knownCount.value)} perkataan · ${Object.keys(s.edits).length} pembetulan makna`} />
        <Row onClick={doImport} title="Import kemajuan" sub="Pulihkan dari fail sandaran" />
      </div>

      <div class="section">Data</div>
      <div class="group">
        <Row onClick={doDownload} title="Muat turun untuk luar talian" sub={dl ? (dl === 'siap' ? 'Siap. Semua data tersedia tanpa internet' : `Memuat turun ${dl}`) : 'Kira-kira 12 MB'} chevron={!dl} />
        <Row href="#/tetapan/sumber" title="Sumber dan lesen" sub={`Versi data ${idx().version}`} />
      </div>

      <div class="group">
        <Row onClick={doReset} title="Padam semua kemajuan" danger chevron={false} />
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
