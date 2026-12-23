# Audit anti-AI-slop + panel HP v7.5.0 (24 Des 2026)

Checklist: `~/workspace/ATURAN-ANTI-AI-SLOP-GUN.md`. Residue yang diaudit: panel bawah HP
menutupi kartu order ketiga, koki agak chibi. Yang diperbaiki: kekurangan terbesar
(panel/order card HP) + nama pelanggan ganda yang ketahuan saat QA. Koki tidak diubah
di putaran ini (dicatat di sisa kekurangan).

## Bukti sebelum (probe Playwright, 3 order aktif, hit-test elementFromPoint di tengah kartu ke-3)

| Viewport | Panel bawah | Overlap kartu ke-3 | Hit-test kartu ke-3 |
|---|---|---|---|
| 390×844 | h254, y472 | 0px | order-card |
| 360×640 | h254, y268 | **82px (tertutup penuh)** | zone-raw (panel) |
| 844×390 | h165, y133 | **64px** (+31px baris bahan) | panel bottombar |
| 667×375 | h165, y118 | **49px** (+46px baris bahan) | ing-btn |

Penyebab: `.bottombar` flex-wrap menumpuk meter/api/aksi jadi 3 baris (254px);
`.orders` dibatasi `max-height:34vh` sehingga kartu ke-3 terpotong scroll (218 vs 258px);
topbar tertimpa tombol pause; catatan resep terpotong; nama pelanggan bisa ganda
(Dek Fajar ×2, Nek Lastri ×2 dalam satu antrean).

## Perbaikan (detail kecil dirancang dulu, lalu CSS)

- Portrait ≤640px: kartu order kompak 67px (dari 82), mulai top:52 → 3 kartu dasar di 263px;
  resep kompak 150px (dari 192); panel bawah grid 2 baris (meter penuh, lalu api+aksi)
  tinggi 130px (dari 254); tombol "Keluar beli bahan" jadi pill melayang di atas panel;
  chip tombol keyboard disembunyikan di layar sentuh; topbar tidak lagi tertimpa pause.
- Landscape ≤500px tinggi: order sebaris di atas (67px), bahan 8 kolom sebaris (44px),
  panel satu baris 74px (dari 165).
- Tablet ≤900px: panel bawah digeser bottom 92→110px agar tidak menimpa baris bahan.
- `makeOrder` menerima daftar nama pelanggan aktif; pelanggan yang sama tidak muncul
  dua kali dalam satu antrean (assertion `uniqueCustomers` di playtest).

## Bukti sesudah (probe yang sama)

| Viewport | Panel bawah | Overlap kartu ke-3 | Hit-test | Tombol <44px |
|---|---|---|---|---|
| 390×844 | h130, y604 | 0px | order-card | 0 |
| 360×640 | h130, y400 | 0px (jarak bebas 137px) | order-card | 0 |
| 844×390 | h74, y260 | 0px | order-card | 0 |
| 667×375 | h74, y245 | 0px | order-card | 0 |

Screenshot: `before/` dan `after/` di folder ini (dari game asli, bukan generate).
Playtest `node shoot.mjs --play`: pass=true, semua assertion true, errors [].
Pose desktop 1 dicek visual: HUD desktop tidak berubah.

## Skor audit checklist 24 poin: 17/24 → 22/24

Gagal sebelum: HUD bertumpuk di HP, kartu ke-3 tidak terlihat/tertap, panel menutupi
scene berlebihan, landscape HP overlap, teks terpotong (topbar/catatan resep),
koki agak chibi, belum diuji HP asli. Lima pertama lulus sesudah perbaikan.

## Sisa kekurangan (jujur)

- Koki masih agak chibi/proporsi belum manusia nyata penuh (residue lama, belum dikerjakan).
- Belum diuji di HP asli; angka di atas dari Chromium headless (swiftshader), bukan FPS HP.
- Huruf di piring kartu order = inisial masakan (N/M/S), bisa terbaca sebagai inisial
  pelanggan — pertimbangan ganti ikon masakan beneran.
- Scene dapur di screenshot HP portrait tampak gelap di area tengah; perlu cek
  pencahayaan/kamera portrait terpisah.
