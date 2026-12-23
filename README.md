# Ifham (افهم)

App web peribadi (PWA, iPhone dahulu) untuk belajar makna setiap perkataan Al-Quran, satu lemma satu kad, disusun daripada yang paling jarang muncul kepada yang paling kerap.

## Bina

```bash
npm install
npm run build:data   # jana public/data/ dari data-src/
npm run dev          # pelayan pembangunan
npm run build        # binaan produksi ke dist/
```

## Data (`data-src/`)

| Fail | Sumber | Lesen |
| --- | --- | --- |
| `quran-uthmani.txt` | Tanzil Quran Text (Uthmani 1.1), tanzil.net | CC BY 3.0, teks tidak boleh diubah |
| `quran-morphology.txt` | Quranic Arabic Corpus 0.4 (fork mustafa0x/quran-morphology) | GNU GPL |
| `basmeih-ms.txt` | Tafsir Pimpinan Ar-Rahman (Abdullah Muhammad Basmeih, JAKIM), melalui Tanzil | Hak cipta JAKIM; jangan ubah teks |
| `jalalain-ar.json` | Tafsir al-Jalalayn (al-Mahalli & al-Suyuti), teks Arab, QUL/Tarteel sumber 523 melalui spa5k/tafsir_api (`node scripts/fetch-jalalain.mjs`) | Karya klasik (domain awam) |
| `jalalain-ms.json` | Terjemahan Melayu petikan Jalalain (draf tidak rasmi oleh Claude), juz 1–30 (1:1–114:6), lengkap | Milik projek |
| `makna-lemma.csv` | Makna Melayu per lemma, draf berpandukan terjemahan JAKIM | Milik projek |
| `lemma-kerja.tsv` | Bentuk madhi (kamus) bagi kata kerja yang lemmanya dalam Corpus bukan madhi | Milik projek |
| `lemma-gabung.json` | Lemma Corpus yang sebenarnya kata kerja yang sama (id lama → id kekal) | Milik projek |
| `lemma-asing.tsv` | Lokasi kata yang Corpus campurkan di bawah satu lemma (contoh لَبِسَ dan لَبَسَ) → lemma, akar dan bab sendiri | Milik projek |
| `kerja-betul.tsv` | Bab yang tiada/silap dalam Corpus (R1/R4 = ruba'i) dan mudhari' marfu' bagi kata kerja yang hanya muncul majzum/mansub | Milik projek |
| `kata-nama.tsv` | Kata nama yang bentuk kadnya jamak atau muthanna (selainnya mufrad), dan jenis kata yang silap dilabel masdar | Milik projek |
| `kamus-uj.json` | Petikan 'Umdat al-Huffaz (al-Samin al-Halabi, Shamela 17829) dan ringkasan Melayu kami berpandukan al-Mu'jam al-Isytiqaqi (Jabal, Shamela 21017) | Teks Arab 'Umdat: domain awam; kitab Jabal berhak cipta, jangan salin teksnya |
| `kamus.json` | Data lama al-Mufradat dan Maqayis, dipakai hanya bila tiada dalam `kamus-uj.json` | Teks Arab: domain awam |
| `categories.json`, `tags.json`, `surah.json` | Konfigurasi kategori, nama jenis kata dan surah | Milik projek |

Ayat Al-Quran dan rujukannya di dalam petikan 'Umdat dibetulkan terus dalam `kamus-uj.json` mengikut mushaf (edisi digitalnya ada silap taip). Jangan jana semula fail itu tanpa memasukkan semula pembetulan tersebut.

Untuk mengubah makna: sunting `data-src/makna-lemma.csv` (lajur `status`: `draf` atau `disemak`), kemudian `npm run build:data`.

## Deploy

GitHub Pages membina dari cawangan `main` melalui `.github/workflows/pages.yml`.
