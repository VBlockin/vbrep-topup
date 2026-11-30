# Website katalog VBREP Top Up

## Isi folder
- `index.html` — struktur halaman
- `style.css` — desain responsif untuk HP dan desktop
- `script.js` — katalog, pencarian, filter, dan formulir order WhatsApp

## Sebelum dipublikasikan
1. Buka `script.js`.
2. Cari `const ADMIN_WHATSAPP = "6285165555383";`
3. Ganti nomor contoh tersebut dengan nomor WhatsApp admin toko (format internasional, angka saja).
4. Ubah nama toko di `index.html` pada `VBREP TOP UP` dan `brandName` bila diperlukan.
5. Pastikan semua nama produk, harga, dan ketentuan sesuai dengan layanan yang benar-benar kamu sediakan.

## Publikasi gratis dengan Cloudflare Pages
1. Buat repository GitHub baru.
2. Upload ketiga file (`index.html`, `style.css`, `script.js`) ke bagian paling atas/root repository.
3. Di Cloudflare Dashboard pilih Workers & Pages → Create application → Pages → Connect to Git.
4. Pilih repository tadi. Framework preset: None. Build command: kosong. Build output directory: `/` atau `.` sesuai pilihan dashboard.
5. Tekan Save and Deploy. Cloudflare akan memberikan alamat `*.pages.dev`.

## Catatan
Ini adalah katalog/demo front-end. Belum ada sistem pembayaran, database, akun admin, atau verifikasi transaksi otomatis. Jangan meminta atau menyimpan password akun game, PIN, maupun OTP pelanggan. Jangan tampilkan logo resmi seolah-olah toko ini terafiliasi dengan penerbit game.
