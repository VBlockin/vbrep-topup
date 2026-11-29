# VBREP-TOPUP

Website top up game dengan frontend HTML/CSS/JS, backend Node.js + Express, dan database SQLite.

## Fitur
- Registrasi/login pelanggan (password di-hash bcrypt).
- Katalog produk, checkout, invoice, metode DANA/QRIS/transfer bank.
- Riwayat dan status pesanan pelanggan.
- Dashboard admin: ringkasan, verifikasi manual/status pesanan, catatan admin, tambah produk.
- Cookie sesi HTTP-only, pembatasan percobaan login dan pembuatan pesanan, Helmet.
- SQLite dengan foreign key dan WAL.

## Catatan pembayaran penting
Ini adalah **starter toko dengan verifikasi pembayaran manual**, bukan integrasi payment gateway otomatis. Admin harus memeriksa mutasi/konfirmasi pembayaran melalui aplikasi penyedia pembayaran, lalu mengubah status pesanan di dashboard. Jangan menganggap pesanan sudah dibayar hanya karena pelanggan mengirim screenshot. Untuk pembayaran otomatis, daftar ke penyedia payment gateway resmi, lakukan proses KYC sesuai ketentuan, dan integrasikan API/webhook server-side dengan verifikasi signature. Jangan pernah menaruh secret key gateway di frontend atau repository publik.

Produk dan harga di database adalah contoh. Periksa kembali nama paket, harga, aturan top-up, serta ketentuan masing-masing publisher sebelum toko dibuka.

## Menjalankan lokal
1. Install Node.js 20 atau lebih baru.
2. Ekstrak project, buka folder `vbrep-topup` di terminal.
3. Jalankan:
   ```bash
   npm install
   ```
4. Salin `.env.example` menjadi `.env`.
5. Ganti `JWT_SECRET` dengan string acak panjang (minimal 32 karakter). Ganti `ADMIN_EMAIL` dan `ADMIN_PASSWORD` dengan kredensial kuat milik admin.
6. Isi detail DANA/bank/QRIS. `QRIS_IMAGE_URL` harus URL gambar QRIS milik toko dari sumber resmi. Jangan masukkan data pembayaran palsu.
7. Jalankan:
   ```bash
   npm start
   ```
8. Buka `http://localhost:3000`.

Admin pertama dibuat otomatis saat server pertama kali berjalan jika `ADMIN_EMAIL` dan `ADMIN_PASSWORD` diisi dan email belum ada. Jika database sudah memiliki akun admin, mengganti env tidak otomatis mengganti password akun tersebut.

## Upload ke GitHub
1. Buat repository baru di GitHub, misalnya `vbrep-topup`.
2. Ekstrak ZIP ini.
3. Buka terminal di folder project:
   ```bash
   git init
   git add .
   git commit -m "Initial VBREP-TOPUP website"
   git branch -M main
   git remote add origin https://github.com/USERNAME/vbrep-topup.git
   git push -u origin main
   ```
4. Pastikan `.env` tidak pernah di-commit. `.gitignore` sudah mengecualikan `.env`, database, dan `node_modules`.

## Deploy ke Render
1. Push project ke GitHub.
2. Di Render pilih **New + → Blueprint** lalu hubungkan repository. `render.yaml` menyiapkan Node service dan persistent disk.
3. Isi environment variables `ADMIN_EMAIL` dan `ADMIN_PASSWORD` di dashboard Render ketika diminta. Gunakan password unik dan kuat.
4. `JWT_SECRET` dibuat otomatis oleh Render pada blueprint.
5. Deploy dan buka URL `.onrender.com` yang diberikan.
6. Uji register pelanggan, login admin, buat order percobaan, lalu ubah statusnya di dashboard.
7. Persistent disk dipasang di `/var/data`, sehingga SQLite memakai `/var/data/vbrep.sqlite`. Jangan menghapus disk jika ingin mempertahankan data.

## Status pesanan
- `PENDING`: menunggu pembayaran/verifikasi.
- `PAID`: pembayaran telah diverifikasi admin.
- `PROCESSING`: top up sedang diproses.
- `COMPLETED`: top up selesai.
- `CANCELLED`: pesanan dibatalkan.

## Sebelum produksi
- Aktifkan HTTPS (Render menyediakan HTTPS).
- Ganti seluruh kredensial contoh; jangan gunakan password contoh.
- Siapkan backup database berkala dan prosedur pemulihan.
- Tambahkan CSRF protection/origin allowlist bila frontend dan API dipisah domain.
- Tambahkan validasi pembayaran melalui payment gateway resmi sebelum menyebut pembayaran otomatis.
- Batasi akses admin, aktifkan 2FA pada akun hosting/GitHub, dan jangan membagikan kredensial.
- Periksa kebijakan publisher game, distributor top-up, pajak, konsumen, dan aturan pembayaran yang berlaku.
- Buat halaman syarat layanan, kebijakan privasi, dan kontak bantuan sebelum menerima pelanggan.

## Endpoint API
- `POST /api/register`, `POST /api/login`, `POST /api/logout`, `GET /api/me`
- `GET /api/config`, `GET /api/products`
- `POST /api/orders`, `GET /api/orders`
- Admin: `GET /api/admin/summary`, `GET /api/admin/orders`
- Admin: `PATCH /api/admin/orders/:id`, `POST /api/admin/products`, `DELETE /api/admin/products/:id`

## Batasan starter
Belum ada integrasi otomatis ke distributor game, payment gateway, notifikasi WhatsApp/email, upload bukti transfer, refund otomatis, atau manajemen stok. Jangan mengiklankan fitur tersebut sebelum benar-benar diimplementasikan dan diuji.

