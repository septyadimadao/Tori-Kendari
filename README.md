# Website Tori Kendari · Kue Tori Tradisional

Website satu halaman bertema cokelat-emas, tanpa framework. Cukup unggah file ke hosting statis (GitHub Pages, Netlify, cPanel).

## Halaman
Setiap menu punya halaman sendiri dan selalu terbuka dari paling atas.
| File | Isi |
|---|---|
| `index.html` | Beranda: status buka/tutup (WITA), foto kue tori, pilihan produk, keunggulan rasa dan cara pesan |
| `produk.html` | Semua produk dengan tombol + dan hitung pesanan |
| `pesan.html` | Pengalihan lama ke `produk.html#hitung` (hitung pesanan kini ada di halaman Produk) |
| `tentang.html` | Tentang kue tori dan tips menyimpan |
| `lokasi.html` | Kontak (toko online): jam layanan, WhatsApp, email |

Kotak pesanan (tombol kanan bawah) ada di semua halaman dan isinya tetap terbawa saat pindah halaman. Header, footer dan kotak pesanan ada di setiap file HTML, jadi kalau mengubahnya, ubah di keempat file utama.

## Data (bagian atas `app.js`)
| Data | Isi sekarang | Lokasi |
|---|---|---|
| Nama | Tori Kendari | `DATA.nama` + teks di `index.html` |
| WhatsApp | 0822-5587-1937 | `DATA.wa` |
| Email | septyadimadao07@gmail.com | `DATA.email` |
| Jam buka | Setiap hari 08.00–20.00 WITA | `DATA.jam` |
| Ongkir | Ditanggung pembeli, gratis minimal 5 kg | `GRATIS_ONGKIR` di `app.js` |
| Produk & harga | Kue Tori pouch 250 g Rp30.000, mika 500 g Rp50.000, mika 1 kg Rp95.000 | `MENU` |
| Ulasan | ditulis pengunjung di `ulasan.html`, disimpan lewat `api/ulasan.js` di Vercel Blob | `SEMBUNYI` di `api/ulasan.js` untuk menyembunyikan |
| Statistik pengunjung | dikirim `app.js`, disimpan `api/kunjungan.js` tanpa identitas, tampil di menu Statistik `catat.html` | `MAKS_BULAN`, `MAKS_HARI` di `api/kunjungan.js`; jangan dinaikkan sembarangan karena jatah simpan Vercel dipakai bersama catatan pesanan |

## Memasang foto produk
1. Unggah foto ke folder `foto/` (misalnya `tori-500g.jpg`, `tori-1kg.jpg`). Ukuran ideal 1200×900 px.
2. Di `app.js`, isi `foto:"foto/tori-500g.jpg"` pada produk yang sesuai. Ilustrasi otomatis diganti foto.

## Cara memasang di GitHub Pages
1. Buat repository baru di github.com (misalnya `tori-kendari`), pilih **Public**.
2. Klik **Add file → Upload files**, lalu seret semua isi folder ini (`index.html`, `style.css`, `app.js`, `favicon.svg`, `README.md`, `.nojekyll`). Klik **Commit changes**.
3. Buka **Settings → Pages**. Pada *Source* pilih **Deploy from a branch**, branch **main**, folder **/ (root)**, lalu **Save**.
4. Tunggu 1–2 menit. Website tampil di `https://<username>.github.io/tori-kendari/`.
5. Untuk domain sendiri (misalnya `depatori.com`), isi kolom **Custom domain** di halaman yang sama.

## Kue tori 3D di beranda

Folder `tori/` berisi bingkai animasi kue yang terbuka saat digulir (48 bingkai, dan 24 bingkai kecil di `tori/m/` untuk HP). Diputar oleh `app.js`.
