# Warung Senja — Game Masak 3D

Dapur warung Indonesia saat matahari terbenam, dibangun dengan three.js dan
standar grafik Lantern Skies v5: ACES tone mapping, bayangan PCF-soft 1536,
matahari sore rendah menembus jendela, tekstur prosedural canvas di semua
permukaan (kayu, plester, ubin, genteng, keramik) lengkap dengan normal map
Sobel dan roughness map, blok perkotaan senja di luar jendela, api biru
kompor, uap wajan, lampu gantung hangat, dan HUD panel gelap transparan.
Tanpa network, tanpa aset eksternal — suara pun prosedural (WebAudio).

## v2 — realisme (2026-12-20)

Peningkatan visual tanpa mengubah gameplay: bahan berdetail (butir nasi,
mie keriting, ayam marbling+lemak+tulang, cabai melengkung+irisan berbiji,
bawang bergaris+belahan cincin, daun berurat, telur dengan kuning
mengkilap), potongan wajan mengikuti bentuk bahan dan menggelap sesuai
kematangan, minyak mengkilap + percikan saat mengaduk, uap berlapis, asap
gelap saat gosong, dinding jelaga, ubin retak, handuk bergelombang,
kalender dinding, berkas cahaya senja + debu melayang, kalibrasi cahaya
(matahari lebih rendah/oranye, rim light, exposure 1.06), vignette ala
depth-of-field, ikon piring hidangan + mood kesabaran di kartu pesanan,
dan getaran kamera halus saat sajian SEMPURNA.

## v5 — rumah dua lantai + warung sembako (2026-12-20)

Koki sedikit dibesarkan. Rumah kita di-rework jadi **dua lantai** khas
perumahan Indonesia (riset: fasad plester pastel, atap genteng pelana,
teras + pagar besi/bata, jendela kaca nako, balkon lantai 2 pagar besi,
tandon air toren, antena TV, jemuran, tanaman pot, tangga luar, jalan
paving/aspal gang, tiang listrik + kabel, lampu jalan). Pintu rumah bisa
dibuka (animasi + suara), koki jalan keluar menyeberang jalan ke **warung
sembako** di seberang — bentuknya dibedakan: satu lantai lebar, etalase
kaca jajanan/sachet, rak mie/bumbu/minyak/gula, rentengan kopi/sampo,
karung + kotak kaca beras berstiker harga, galon berjajar, gas LPG 3 kg
hijau, kulkas showcase, timbangan, toples permen, banner, bangku, lampu
terang, dan karakter pemilik (Bu Lastri, batik + hijab) yang melayani dan
menyerahkan kantong belanja. **Stok bahan berkurang** tiap masak; beli
bahan pakai koin (per bahan +3, atau paket semua +3), stok terisi, pulang
masuk dapur lanjut masak. HUD stok + interaksi `E` + penanda tujuan;
kamera TPP di luar (jalan `WASD`), kamera masak di dapur, `C` tetap.

## Cara main

1. **Baca pesanan** pelanggan di kiri (nama, resep, bar kesabaran).
   Klik kartu untuk memilih pelanggan yang dilayani.
2. **Masukkan bahan** sesuai checklist resep: klik mangkuk/botol di meja
   atau tombol `1`–`8`. Bahan salah mengurangi skor.
3. **Atur api** (`Q`/`W` atau tombol Rendah/Sedang/Tinggi) dan **tahan
   `Spasi`** (atau tahan klik wajan) untuk mengaduk — kematangan naik lebih
   cepat, bahan melompat, desis makin kencang.
4. **Sajikan** (`Enter`) saat jarum kematangan di zona hijau. Zona
   "sempurna" di tengah hijau memberi bonus; terlalu lama = gosong
   (buang dengan `X`).
5. Capai **target koin** sebelum hari berakhir. Pelanggan pergi kalau
   kesabarannya habis — pelanggan buru-buru membayar tip lebih besar,
   pesanan besar membayar dobel.
6. Resep terbuka bertahap (hari 1 Nasi Goreng + Mie Goreng, hari 2 Sate Ayam,
   hari 3 Sup Sayur, hari 4 Rendang) dan kamu memilih **satu upgrade dapur**
   antar-hari (kompor cepat / kursi nyaman / pelayanan ramah).
   **Bumbu spesial** (`B`, 3×/hari) memberi bonus koin untuk sajian matang.
   Combo sajian berurutan menaikkan skor.

## Kontrol

| Aksi | Mouse | Keyboard |
|---|---|---|
| Masukkan bahan | klik mangkuk | `1`–`8` |
| Atur api | tombol api | `Q` / `W` |
| Aduk | tahan klik wajan | tahan `Spasi` |
| Sajikan | tombol Sajikan | `Enter` |
| Buang masakan | tombol Buang | `X` |
| Bumbu spesial | klik toples bumbu | `B` |
| Pilih pesanan | klik kartu pesanan | Tab + Enter/Spasi pada kartu |
| Keluar / ngobrol / pulang | — | `E` |
| Beli paket di warung | klik panel | `F` |
| Kamera dapur | — | `C` |
| Pause / suara | tombol pause | `P`/`Esc` · `M` (Esc menutup dialog dulu) |
| Jalan di luar rumah | — | `WASD` / panah |

## Menjalankan

Buka `game/index.html` lewat server statis apa pun, mis.
`python3 -m http.server -d game 8000` lalu kunjungi `http://localhost:8000`.
Pose screenshot deterministik: `index.html?shot=1` … `?shot=8`
(1 dapur, 2 luar rumah, 3 aerial, 4 jalan kampung, 5 lapangan,
6 dialog/belanja Bu Lastri, 7 aerial lebar, 8 close-up masak:
api di bawah wajan + tangan koki memegang sutil).

QA otomatis butuh server di port 8951:
`python3 -m http.server -d game 8951`, lalu
`SHOT_FAST=1 node shoot.mjs --play --w 640 --h 400`.
Screenshot QA ditulis ke `/tmp/previews/cooking-preview-N.png`
(atau folder `--out`), bukan langsung menimpa `screenshots/`.

## v6 — layout kota + 4 rumah NPC + 10 NPC berdialog (2026-12-21)

Terrain/layout dulu: kavling-kavling jelas, jalan **berkelok** + trotoar +
selokan + zebra cross, taman kecil, kavling kosong berumput untuk rumah
berikutnya (data `LAYOUT` di neighborhood.js). Baru rumah di atas kavling:
rumah kita (tangga **di dalam**, pintu balkon + pintu kamar lantai 2),
warung sembako Bu Lastri, dan 4 rumah NPC beda-beda hasil riset perumahan
Indonesia — tukang industrial atap seng, penjahit ruko-rumah 2 lantai dak
+ garasi rolling, ojek perumahan sederhana pelana + carport motor, guru
kaya joglo limas mewah 2 lantai + carport mobil + taman luas. Tiap rumah:
pekarangan depan, teras bervariasi, pagar+gerbang, massa berlekuk (sayap,
lisplang, talang, pilaster, gorden, ventilasi, AC, toren). Tiang listrik
jarang (jarak wajar), lampu jalan di tepi trotoar tidak menutup akses.
Kendaraan detail: motor, mobil, sepeda, sebagian bergerak di jalan berkelok.
**10 NPC** berkepribadian konsisten (Bu Lastri, Pak Darto, Rina, Bang Udin,
Bu Guru Ratna, Pak Bambang RT, Sinta, Mbah Wiryo, Dimas kurir, Raka) dengan
dialog lokal kontekstual bahasa gaul natural + pilihan respons + ingatan
hubungan; tekan **E** dekat warga untuk ngobrol. Game statis offline tanpa
kunci API — dialog AI eksternal hanya hook opsional `window.WS_NPC_AI`.

## v7 — HUD kontekstual + kampung hidup (2026-12-21)

HUD mengikuti konteks: di dapur tampil penuh (bahan, meter kematangan,
api, sajikan/buang, checklist resep); di luar rumah tombol masak hilang,
tersisa status atas ringkas, ringkasan pesanan kecil, petunjuk interaksi,
panel belanja muncul saat dekat etalase warung, dialog hanya saat berinteraksi. Kampung diperluas jadi
**14 rumah warga** di luar rumah kita + warung sembako: 4 rumah NPC lama
+ 10 rumah tambahan di ujung jalan dan baris belakang lewat gang, semua
beda warna fasad/trim/atap/setback/teras/carport. Ada **lapangan kampung**
(rumput, garis, gawang, bangku, pohon, anak bermain), kebun warga
(bedeng sayur, pisang, mangga), pekarangan, pagar, jemuran, kendaraan,
kavling kosong, dan jarak antar-rumah oleh kebun/halaman/gang — bukan
deret kotak rapat. Audit penempatan terprogram memeriksa overlap kavling,
rumah vs koridor jalan, dan overlap lapangan. Suara NPC memakai tipe suara
beda per karakter (pitch/rate bahasa Indonesia, subtitle dialog tetap tampil),
autosave lokal, pause `P`/`Esc` dengan panel pengaturan volume/mute,
mute `M`, kontrol sentuh jalan + interaksi di luar rumah, area jalan sampai
lapangan/kebun/baris belakang, hubungan NPC dibatasi dan Bu Lastri memberi
harga paket akrab setelah cukup akrab, dan panel toko menampilkan stok saat ini.

## v7.1 — unslop P2: kampung tanpa menara kotak (2026-12-22)

Backdrop kota lama dibersihkan: 8 menara kotak abu (4 di kampung, 4 di
backdrop dapur) diganti deret rumah ber-atap genteng/dak + toren; jalan
melintang backdrop dapur yang dulu memotong lapangan/kebun digeser ke
utara jauh (z=-47,5) bersama deret rumah, pohon, lampu, dan tiangnya;
tanah kosong coklat di aerial diisi petak kebun/lahan bertekstur +
pohon di luar kavling. Semua emoji UI tersisa (toast, akhir hari,
upgrade, tutorial, dialog, pelanggan) diganti label teks "koin" dsb.
Target sentuh tombol utama minimal 44px di semua ukuran layar, font
mikro 10,5px naik ke 12px. Pose QA baru `?shot=8` close-up masak
memverifikasi api biru tetap di bawah wajan dan tangan koki terlihat.
Laporan + before/after: `docs/unslop/2026-12-22-p2.md`.

## Struktur

- `game/index.html` — HUD DOM + CSS
- `game/src/textures.js` — tekstur prosedural canvas + normal Sobel
- `game/src/kitchen.js` — dapur, kompor/api/uap, jendela + blok kota senja
- `game/src/ingredients.js` — mangkuk bahan, botol kecap, bumbu, potongan wajan
- `game/src/orders.js` — resep, bahan, pelanggan
- `game/src/chef.js` — model koki + animasi
- `shoot.mjs` — screenshot pose + playtest QA otomatis
- `game/src/audio.js` — suara prosedural WebAudio (desis, lonceng, koin…)
- `game/src/neighborhood.js` — layout kavling kota, jalan berkelok, rumah kita, warung sembako, 14 rumah warga, lapangan/kebun
- `game/src/npcs.js` — data 10 NPC + mesin dialog lokal kontekstual
- `game/src/hud.js` — HUD: pesanan, checklist, meter kematangan
- `game/src/main.js` — renderer, game loop, input, pose `?shot=`
- `game/vendor/three.min.js` — three.js (library)
- `main.ts` — menyalin `game/` + `screenshots/` ke `/output`
  (`MAKEFUN_OUTPUT_DIR` dihormati)

## Screenshot

![Dapur HUD penuh](screenshots/shot-1.jpg)
![Luar rumah HUD ringkas](screenshots/shot-2.jpg)
![Aerial kampung](screenshots/shot-3.jpg)
![Jalan kampung rumah NPC](screenshots/shot-4.jpg)
![Lapangan kampung](screenshots/shot-5.jpg)
![Dialog dan belanja Bu Lastri](screenshots/shot-6.jpg)

Lisensi: MIT.

Catatan versi: v3/v4 adalah perbaikan visual kecil (koki proporsional, handuk/plate) yang digabung dalam riwayat commit, bukan rilis terpisah.
