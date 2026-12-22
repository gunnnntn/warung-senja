# Perbagus jalan Warung Senja v7.3.0 (22 Des 2026)

Perintah Gun: "Lagi perbagus lagi jalannya". Geometri v7.2.0 tidak diubah
(aspal 4,0 konstan, koridor ±3,45 bersih); yang diperbagus tampilannya:

- **Aspal khusus jalan** (`roadAsphaltCanvas` 512): jejak ban dua lajur,
  tambalan persegi bertepi tar, sambungan tar memanjang, retak rambut,
  debu pasir di tepi dekat kerb, agregat kontras. Tidak flat lagi.
- **Marka cat aus** (`roadPaintCanvas`): garis tepi baru offset persis
  ±1,82, marka tengah berhenti sebelum zebra (dulu menembus zebra),
  zebra + garis henti cat mengelupas putih tulang, tidak neon.
- **Kerb cat hitam-putih** bergantian (`kerbCanvas`), guiding block
  kuning redup di tengah trotoar, paving trotoar bervariasi + lumut
  sudut + ubin retak sesekali.
- **Selokan**: air gelap memantulkan senja, grill berjeruji 5 batang,
  inlet drainase di muka kerb selang-seling sisi.
- **Lampu jalan** 7 titik selang-seling sisi offset persis ±3,55:
  kaki beton, armatur berkap, glow + kolam cahaya di aspal, 3 point
  light di titik tengah (hemat performa).
- **Detail kampung**: polisi tidur hitam-kuning aus di z=-2,2 & 7,6,
  manhole bering baja, tambalan permukaan, semak + rumput tepi di
  luar koridor ±3,72 (menghindari gang/zebra), ramp trotoar di ujung
  zebra, apron + ramp + bollard di mulut gang (sambungan mulus).

## Bukti
- `audit-perbagus.mjs`: semua objek baru di luar koridor, permukaan
  jalan sesuai zonanya. Audit lama `../jalan-audit-2026-12-22/` tetap
  bersih kecuali permukaan gang/zebra/setapak itu sendiri.
- Screenshot before (v7.2.0) / after (v7.3.0) pose 4 ground + 7 aerial.
- Playtest `shoot.mjs --play`: lihat laporan commit.
