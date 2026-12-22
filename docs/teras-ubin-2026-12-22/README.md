# Teras/ubin berhenti di batas kavling + audit lintasan kart v7.4.0 (22 Des 2026)

Perintah Gun 19:24–19:25 WIB: teras rumah orang ubinnya mengganggu jalan;
standar jalan dimiripkan lintasan kart (terukur persis titik demi titik);
lantai coklat-coklat (ubin teras) berhenti di batas kavling, tidak masuk
trotoar/selokan/aspal, warnanya tidak menyatu mengaburkan tepi jalan.

## Temuan (sebelum)
- Ubin kavling persegi panjang vs jalan berkelok: **11/16 kavling hadap
  jalan menjorok** ke koridor (min |d| dari centerline 1,99–3,35; koridor
  selokan luar 3,45). Terparah kavling kosong timur 1,99 (di tepi aspal).
- Pelataran rumah kita x maks 8,9: d=-0,96 — **ubin di atas aspal**.
  Setapak kita d=-1,90 (aspal), drive garasi penjahit d=-2,26 (trotoar),
  rumput warung d=2,43 (trotoar).
- Teras Mbak Dewi (e-utara) slab d=2,92 trotoar; tiang kanopi kita
  d=-2,08; kursi teras kita d=-2,55; pot warung di trotoar.
- Warna ubin kavling = paving trotoar yang sama (abu-coklat), tepi jalan
  kabur.

## Perbaikan
- `clippedSurface()`: semua permukaan pelataran (ubin kavling, yard,
  setapak, rumput pekarangan, path, drive garasi, rumput warung) tepi
  depannya mengikuti **batas kavling kurva offset normal persis 3,55**
  dari centerline (di luar selokan 3,45, segaris pagar). Tidak ada
  permukaan tumpang tindih jalan, tidak ada celah ke pagar.
- Border beton depan kavling bersegmen mengikuti lengkung batas.
- Ubin teras baru `terasTile`: krem + terakota bermotif belah ketupat,
  beda jelas dari paving trotoar abu-coklat dan aspal gelap.
- Slab teras warga/ojek dipersempit sampai batas; tiang kanopi/carport,
  kursi, jemuran, kebun, pohon, kendaraan di-clamp ke dalam kavling;
  prop rumah kita rapat fasad; pot warung dan orang yang berdiri di
  trotoar digeser masuk.

## Audit gaya lintasan kart (`audit-lintasan.mjs`)
- 297 titik ukur centerline z=-36..38 langkah 0,25.
- Lebar aspal 4,000 konstan, error maks 0,000000.
- Offset marka tepi ±1,8 / kerb ±2,06 / trotoar ±2,045–3,195 /
  selokan ±3,11–3,45 / batas kavling ±3,55: error maks 0,0016.
- Diskretisasi ribbon segmen 0,8: deviasi tepi maks 0,0020.
- Marka tengah offset 0, dash 0,14×1,15 tiap 2,3, berhenti di zebra;
  zebra di dalam span aspal; polisi tidur sampai ±1,99 < tepi 2,0.
- Ubin kavling menjorok: sebelum 11/16 → sesudah **0/16**, min |d|
  sesudah tepat 3,55 semua kavling hadap jalan.

Screenshot before = v7.3.0 (pose 4 ground + 7 aerial), after = v7.4.0.
Playtest `shoot.mjs --play`: lihat laporan commit.
