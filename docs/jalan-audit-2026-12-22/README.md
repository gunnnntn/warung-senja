# Audit jalan Warung Senja vs aturan jalan Gun (22 Des 2026)

Pertanyaan Gun: "untuk warung senja jalannya udah sesuai aturan saya belom?"
Jawaban jujur: **belum** di v7.1 — jalan utamanya sendiri sudah terukur,
tapi banyak bangunan/prop menjorok ke koridor jalan. Diperbaiki di v7.2.0.

## Geometri jalan (sudah sesuai, tidak diubah)
- Centerline berkelok mulus: `roadX(z)=10.7+1.15·sin((z-2.6)·0.145)`,
  amplitudo 1,15, panjang gelombang 43,3, yaw maks 9,5°, radius belok min 41,4.
- Aspal lebar **4,0 konstan** (ribbon mengikuti centerline, offset normal).
- Trotoar 1,15 di offset ±2,62; kerb ±2,06; selokan 0,34 di ±3,28.
  Koridor total ±3,45 dari centerline.
- Marka putus-putus 0,14×1,15 tiap 2,3 tepat di centerline, yaw mengikuti lengkung.
- Kendaraan bergerak di lane ±0,95 (sepeda 1,55), posisi dari roadX(z)+lane.

## Pelanggaran ditemukan (v7.1, jarak tegak lurus dari centerline)
Aspal = |d|<2,0 · Trotoar = |d|<3,195 · Selokan = |d|<3,45
- Carport guru: tiang d=0,01 dan -0,43 (**di tengah aspal**), pusat mobil d=1,14.
- Carport Bang Jaya: tiang d=1,31 dan 1,71 (aspal), motor di trotoar.
- Pagar rumah kita lurus x=8,72 memotong jalan berkelok (d=-1,13 di ujung utara).
- Bangku warung d=1,50, tiang kanopi d=1,32, pot d=1,39 (aspal);
  etalase/karung/krat/motor/sepeda/tabung gas menutup trotoar.
- Bu Lastri berdiri d=1,82 (tepi aspal), spot Bu Ratna d=1,25 (aspal),
  Dimas di selokan d=3,28.
- Pagar kavling lurus masuk koridor: tukang, ojek, e-utara, w-selatan1/2, e-selatan2.
- Gang timur-utara dan barat-selatan tidak menyambung trotoar (celah 0,5-0,8).
- Zebra cross tidak mencapai tepi trotoar barat.

## Perbaikan (v7.2.0)
- Kavling guru (x 17,8→19,4, setback 1,2) dan Bang Jaya (x 17,8→19,0,
  setback 0,55) digeser timur keluar koridor; carport dirampingkan
  (tiang front±1,95 warga, ±2,35 guru).
- Warung digeser 1,0 ke timur (grup + kavling): etalase, bangku, tiang
  kanopi, tabung gas, pot, krat, motor, sepeda semua keluar koridor.
- Pagar + papan nama kavling di-clamp ke luar koridor sepanjang kavlingnya
  (`corridorEdgeX`, margin 3,55) — semua pagar sekarang jarak min ≥3,52.
- Pagar depan rumah kita dihapus: fasad langsung ke trotoar seperti rumah
  pinggir jalan; pagar lurus tidak bisa mengikuti jalan berkelok.
- Spot NPC, jalur jalan koki, collision, marker disesuaikan koordinat baru.
- Gang disambungkan ke trotoar; zebra span 8,86..12,49 di dalam aspal 8,7..12,7.

## Bukti
- `audit-jalan.mjs` — ukur ulang kapan saja: sesudah perbaikan tidak ada
  objek di ASPAL/TROTOAR/SELOKAN kecuali permukaan jalan itu sendiri
  (zebra, setapak, gang, drive garasi).
- Screenshot before/after aerial (pose 7) + ground (pose 4) di folder ini.
- Playtest penuh `shoot.mjs --play`: pass, layoutAudit overlaps/roadViolations
  kosong, perjalanan dapur→warung→pulang utuh, 0 error.
