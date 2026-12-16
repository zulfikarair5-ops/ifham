# Ringkasan Jabal (tab "Makna akar kata")

`akar.json` = senarai akar (bentuk Quranic Corpus) yang perlu ringkasan.
Fail `j-NN.txt` = ringkasan Melayu SENDIRI (bukan terjemahan/petikan) bagi
"المعنى المحوري" dalam al-Mu'jam al-Isytiqaqi al-Mu'assal (Jabal, Shamela 21017).
Teks Jabal berhak cipta: JANGAN masukkan teks Arabnya ke repo ini.

Format setiap entri:

    @ROOT
    J: <1-3 ayat Melayu, perkataan sendiri>
    JP: <page id shamela.ws/book/21017/ID>

Akar yang tiada entri dalam Jabal: `@ROOT` diikuti `J: -` dan tiada JP.

## Status
j-00..j-08.txt: all 1,641 roots done (مجس has no Jabal entry, "J: -").
Compile: join j-*.txt (dropping "J: -" roots) with the Umdat batches through
alat/compile_uj.py -> data-src/kamus-uj.json.
