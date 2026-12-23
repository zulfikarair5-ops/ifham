import { idx } from '../data';
import { download, isReady, progress, type Pack } from '../offline';
import { state, save, exportJSON, importJSON, resetAll, knownCount } from '../store';
import { go, back, TopBar, LargeTitle, Row, Seg, ask, toast, IconCheck } from '../ui';
import type { CatId } from '../data';
import { fmt } from '../logic';

export function Settings() {
  const s = state.value;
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
  const doReset = () => ask({ title: 'Padam semua kemajuan?', message: `${fmt(knownCount.value)} perkataan yang ditanda faham dan pembetulan makna akan dipadam dari peranti ini. Tindakan ini tidak boleh dibuat asal.`, confirm: 'Padam semua', destructive: true, run: () => { resetAll(); toast('Kemajuan dipadam'); go('/'); } });
  const toggleCat = (id: CatId) => { const on = s.cats.includes(id); if (on && s.cats.length === 1) return toast('Pilih sekurang-kurangnya satu jenis'); save({ cats: on ? s.cats.filter((c) => c !== id) : [...s.cats, id] }); };
  const doDownload = async (p: Pack) => {
    if (progress[p].value !== null || isReady(p)) return;
    const failed = await download(p);
    toast(failed ? `${fmt(failed)} fail gagal. Tekan sekali lagi untuk sambung` : p === 'data' ? 'Kad dan tafsir tersedia tanpa internet' : 'Mushaf tersedia tanpa internet');
  };
  const packSub = (p: Pack, size: string) => { const n = progress[p].value; return n !== null ? `Memuat turun ${n}%` : isReady(p) ? 'Siap. Tersedia tanpa internet' : size; };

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
        <Row onClick={() => doDownload('data')} title="Kad dan tafsir luar talian" sub={packSub('data', 'Kira-kira 18 MB')} chevron={!isReady('data')} />
        <Row onClick={() => doDownload('mushaf')} title="Mushaf luar talian" sub={packSub('mushaf', 'Kira-kira 50 MB. Guna Wi-Fi')} chevron={!isReady('mushaf')} />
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
        <p><b>Makna perkataan</b><br />Makna Melayu setiap perkataan didraf dan disemak oleh Claude (AI) berpandukan terjemahan Basmeih (JAKIM). Ia bukan terjemahan rasmi dan belum disemak oleh guru. Label tatabahasa yang tiada atau tersilap dalam data morfologi juga dibetulkan dengan cara yang sama. Guna butang pensel pada kad untuk membetulkan makna; pembetulan anda ikut dieksport.</p>
        <p><b>Kamus: makna perkataan</b><br />Petikan <i>'Umdat al-Huffaz</i>, al-Samin al-Halabi (w. 756H), teks <a href="https://shamela.ws/book/17829" target="_blank" rel="noopener">al-Maktabah al-Shamilah</a>. Silap taip pada ayat Al-Quran dan nombor ayat dalam edisi digital itu telah dibetulkan mengikut mushaf. Terjemahan Melayunya draf tidak rasmi oleh Claude.</p>
        <p><b>Kamus: makna akar kata</b><br />Ringkasan Melayu kami sendiri (draf Claude) berpandukan <i>al-Mu'jam al-Isytiqaqi al-Mu'assal</i>, Muhammad Hasan Jabal (<a href="https://shamela.ws/book/21017" target="_blank" rel="noopener">al-Maktabah al-Shamilah</a>). Ia bukan petikan kitab, dan sebahagian ayat tentang penggunaan dalam Al-Quran ialah tambahan kami. Akar <span class="ar" lang="ar">مجس</span> sahaja memakai <i>Maqayis al-Lughah</i>, Ibn Faris (<a href="https://shamela.ws/book/21710" target="_blank" rel="noopener">al-Maktabah al-Shamilah</a>).</p>
        <p><b>Tafsir</b><br />Tafsir al-Jalalayn, Jalal al-Din al-Mahalli dan Jalal al-Din al-Suyuti, teks Arab daripada QUL (Tarteel) melalui <a href="https://github.com/spa5k/tafsir_api" target="_blank" rel="noopener">spa5k/tafsir_api</a>. Terjemahan Melayunya draf tidak rasmi oleh Claude. Semak dengan guru atau terjemahan bercetak.</p>
        <p><b>Fon</b><br />KFGQPC Hafs, KFGQPC Uthman Taha Naskh dan fon mushaf QPC V1 (King Fahd Glorious Qur'an Printing Complex, Madinah), Amiri Quran dan Plus Jakarta Sans (kedua-duanya SIL Open Font License).</p>
        <p class="muted">Ifham tidak menghantar sebarang data keluar dari peranti anda. Tiada analitik, tiada kuki pihak ketiga.</p>
      </div>
    </div>
  );
}
