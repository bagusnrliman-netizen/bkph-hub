# Panduan PWA BKPH-Hub Linduk

Paket ini mengubah BKPH-Hub menjadi aplikasi yang bisa dipasang di HP dan komputer, dibuka dari ikon sendiri tanpa address bar, dan tetap terbuka saat sinyal hilang. Backend tetap Google Apps Script. Frontend dihosting di hosting statis gratis dan berbicara ke backend lewat `fetch`.

```
PWA (hosting statis, HTTPS)  ──fetch POST──▶  Apps Script /exec  ──▶  Spreadsheet
```

## Isi paket

```
bkph-hub-pwa/
├── index.html              aplikasi (semua pustaka & font sudah lokal, tanpa CDN)
├── config.js               ← SATU-SATUNYA berkas yang wajib Anda ubah
├── manifest.webmanifest    nama, warna, dan ikon aplikasi
├── sw.js                   service worker (cache & mode offline)
├── icons/                  ikon 192, 512, maskable, iOS, favicon
├── vendor/                 Bootstrap, Chart.js, SweetAlert2, SheetJS, jsPDF, html2canvas
├── fonts/                  Plus Jakarta Sans, DM Mono, ikon Material (dipangkas 5,4 MB → 26 KB)
├── tools/stamp_version.py  alat memperbarui versi (opsional, perlu Python)
├── _headers                pengaturan cache untuk Netlify / Cloudflare Pages
└── .nojekyll               untuk GitHub Pages
```

Total sekitar 2,6 MB. Berkas ini diunduh sekali, lalu dibuka dari perangkat.

---

## Langkah 1. Pastikan backend siap

Backend harus berupa `codebkphhub.gs` versi keamanan, dan `setupSecurity()` sudah dijalankan.

1. Buka proyek Apps Script, lalu **Deploy → Manage deployments**.
2. Klik ikon pensil pada deployment Web app, pilih **Version: New version**, lalu **Deploy**. Memakai deployment yang sama menjaga URL tetap.
3. Pastikan pengaturannya:
   - **Execute as:** Me
   - **Who has access:** **Anyone** (bukan "Anyone with Google account"; `fetch` dari domain lain tidak membawa login Google)
4. Salin **Web app URL** (berakhiran `/exec`).
5. **Uji:** buka `URL-Anda/exec?api=ping` di browser. Hasil yang benar:
   ```json
   {"ok":true,"name":"BKPH-Hub","version":"2.0.0","time":"..."}
   ```
   Jika yang muncul halaman login Google, berarti akses belum "Anyone".

## Langkah 2. Isi `config.js`

Buka `config.js` dengan Notepad, isi URL dari langkah 1, lalu simpan:

```js
window.BKPH_CONFIG = {
  GAS_API_URL: 'https://script.google.com/macros/s/AKfycb.../exec'
};
```

Jika dikosongkan, aplikasi berjalan dalam **mode pratinjau** dengan data contoh, ditandai lencana oranye di layar login. Itu penanda Anda lupa mengisi URL.

## Langkah 3. Unggah ke hosting (pilih satu)

Syarat PWA adalah **HTTPS**, dan ketiga layanan di bawah menyediakannya gratis.

### A. Netlify Drop (paling mudah, sekitar 2 menit)
1. Buka **app.netlify.com/drop** dan masuk (bisa dengan akun Google).
2. **Seret folder `bkph-hub-pwa`** ke halaman itu.
3. Tunggu selesai. Anda mendapat alamat seperti `https://nama-acak.netlify.app`.
4. Opsional: **Site configuration → Change site name** untuk alamat yang mudah diingat.

### B. GitHub Pages
1. Buat repository baru, misalnya `bkph-hub` (Public).
2. **Add file → Upload files**, seret **isi** folder `bkph-hub-pwa` (bukan foldernya), lalu **Commit changes**.
3. **Settings → Pages → Build and deployment → Source: Deploy from a branch**, pilih **main** dan **/(root)**, lalu **Save**.
4. Tunggu 1–2 menit. Alamatnya `https://namaanda.github.io/bkph-hub/` (sudah diuji, berjalan di subfolder).

### C. Cloudflare Pages
1. **dash.cloudflare.com → Workers & Pages → Create → Pages → Upload assets**.
2. Beri nama proyek, seret folder `bkph-hub-pwa`, klik **Deploy**.
3. Alamatnya `https://nama.pages.dev`.

## Langkah 4. Periksa

Buka alamat aplikasi di Chrome, tekan **F12 → tab Application**:

| Bagian | Hasil yang benar |
|---|---|
| **Manifest** | Nama "BKPH-Hub Linduk", 3 ikon, tanpa galat; bagian *Installability* tidak menampilkan masalah |
| **Service workers** | Status *activated and is running* |
| **Cache storage** | Ada `bkph-hub-1.0.0` berisi sekitar 24 berkas |
| **Uji offline** | Centang **Offline** di tab Service workers, muat ulang: aplikasi tetap terbuka |

Lalu login dengan akun asli. Jika data dashboard tampil, alur PWA → backend sudah tersambung.

## Langkah 5. Memasang di perangkat

| Perangkat | Cara |
|---|---|
| **Android (Chrome)** | Buka aplikasi → menu **Menu → Pasang Aplikasi** di sidebar, atau Chrome **⋮ → Instal aplikasi**. Ikon muncul di layar utama. |
| **iPhone / iPad** | Wajib **Safari**. Ketuk **Bagikan → Tambahkan ke Layar Utama → Tambah**. Safari tidak menampilkan dialog otomatis. |
| **Windows / Mac (Chrome, Edge)** | Klik ikon pasang di ujung kanan address bar, atau **Pasang Aplikasi** di sidebar. |

## Memperbarui aplikasi di kemudian hari

1. Ubah berkas yang perlu (mis. `index.html` atau `config.js`).
2. Jalankan dari dalam folder: `python3 tools/stamp_version.py`. Alat ini menulis ulang daftar berkas offline dan nomor versi di `sw.js`. Tanpa Python, ubah manual baris `const VERSION = '1.0.0'` menjadi `'1.0.1'`.
3. Unggah ulang seluruh folder ke hosting.
4. Pengguna melihat pemberitahuan **"Versi baru aplikasi tersedia"**. Mereka mengetuk **Perbarui** kapan siap, jadi pekerjaan yang sedang diketik tidak terpotong.

Mengubah **URL backend** cukup dengan mengedit `config.js`; berkas ini selalu diambil dari jaringan lebih dulu.

---

## Cara kerja offline dan batasannya

- **Yang tersedia offline:** tampilan aplikasi, font, ikon, dan pustaka.
- **Yang butuh internet:** login, memuat data, dan menyimpan input. Saat offline muncul bilah merah dan pesan ramah, bukan galat teknis.
- **Data tidak disimpan di perangkat.** Respons dari server sengaja tidak di-cache, jadi HP yang hilang tidak membawa data kegiatan. Konsekuensinya, input tidak bisa dibuat saat offline. Antrean input offline bisa ditambahkan nanti, tetapi perlu kebijakan keamanan tersendiri.
- Setelah koneksi kembali, data dimuat ulang otomatis.

## Keamanan

- Semua pustaka dihosting sendiri. Aplikasi tidak memuat apa pun dari CDN pihak ketiga.
- `index.html` memuat **Content-Security-Policy** yang hanya mengizinkan koneksi ke diri sendiri dan `script.google.com` / `script.googleusercontent.com`. Jika data dicuri lewat skrip jahat, pengiriman ke server penyerang diblokir. Karena aplikasi memakai skrip inline, CSP ini membatasi tujuan pengiriman data, bukan mencegah eksekusi skrip. Pencegahan injeksi tetap berasal dari sanitasi server.
- **URL backend di `config.js` bukan rahasia**; siapa pun yang membuka aplikasi bisa melihatnya. Perlindungannya ada di login, token sesi, validasi, dan anti-brute-force di backend.
- Token sesi disimpan di `sessionStorage` dan hilang saat tab/aplikasi ditutup. Aplikasi keluar otomatis setelah 30 menit tidak aktif.
- Jika memakai domain/hosting lain untuk backend, ubah `connect-src` pada tag `<meta http-equiv="Content-Security-Policy">` di `index.html`.

## Pemecahan masalah

| Gejala | Penyebab dan solusi |
|---|---|
| Lencana oranye "Mode pratinjau" | `config.js` belum diisi atau salah tempat. Isi `GAS_API_URL`. |
| "Tidak dapat terhubung ke server" | (1) URL salah atau tidak berakhiran `/exec`; (2) akses deployment bukan **Anyone**; (3) memang offline. Uji `…/exec?api=ping`. |
| "Fungsi tidak dikenal" | Backend belum di-deploy ulang dengan kode terbaru. Lakukan **New version**. |
| "Sesi tidak valid" | Sesi habis (6 jam di server atau 30 menit tidak aktif). Login ulang. |
| Tombol "Pasang Aplikasi" tidak ada | Aplikasi sudah terpasang; atau tidak lewat HTTPS; atau di iPhone buka lewat Safari (menunya muncul, tetapi caranya lewat Bagikan). |
| Versi baru tidak muncul | Pastikan nomor `VERSION` di `sw.js` berubah. Hosting jangan men-cache `sw.js` (sudah diatur di `_headers`). Tutup semua jendela aplikasi lalu buka lagi. |
| Tampilan lama setelah unggah | Tutup aplikasi sepenuhnya; pembaruan memasang versi baru saat dibuka berikutnya. |
| Layar putih di GitHub Pages | Isi folder harus berada di root repository, bukan di dalam folder lagi. |
| Galat CORS di konsol | Pastikan deployment Web app (bukan "API Executable") dan akses **Anyone**. Permintaan memakai `text/plain` sehingga tidak ada preflight. |

## Catatan iOS

- Pemasangan hanya lewat Safari dan tanpa dialog otomatis.
- Aplikasi yang sudah di layar utama tidak terkena pembersihan data setelah 7 hari tidak dipakai seperti situs biasa.
- Notifikasi push dan sinkronisasi latar belakang tidak tersedia di paket ini.
