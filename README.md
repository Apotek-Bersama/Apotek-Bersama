# Apotek Bersama — Aplikasi Web Responsif

Implementasi antarmuka web responsif (*mobile-first* & *desktop-friendly*) untuk **Sistem Informasi Penjualan dan Manajemen Stok Apotek Bersama** berdasarkan dokumen **SKPL**, **DPPL**, dan desain **Figma**.

## Fitur Utama

- **Pelanggan (Customer)**
  - Registrasi akun, Login, Verifikasi OTP, dan Lupa Kata Sandi (`FR-01` – `FR-03`)
  - Katalog obat bebas (OTC) & wajib resep, pencarian kata kunci, dan filter kategori (`FR-04`, `FR-05`)
  - Keranjang belanja dengan validasi batas stok fisik (`FR-06`, `FR-07`)
  - Checkout dengan validasi stok (`FR-08`), unggah foto resep (`JPG/PNG`), input nama pasien (`FR-09`), serta deteksi duplikat resep otomatis menggunakan hash **SHA-256** (`FR-10`)
  - Pilihan metode pembayaran (Transfer Bank, QRIS, E-wallet, Bayar di Tempat) setelah resep disetujui (`FR-12`)
  - Riwayat & pelacakan progres pesanan 5 tahap (`FR-13`)
- **Admin / Apoteker**
  - Dashboard operasional terproteksi role `admin` (`NFR-02`)
  - Ringkasan & peringatan otomatis **Stok Menipis (< 5 unit)** (`FR-16`)
  - Manajemen data obat (Tambah, Edit, Hapus) & update stok fisik (`FR-14`, `FR-15`)
  - Verifikasi keaslian resep dokter beserta indikator duplikat SHA-256 (`FR-11`)
  - Pemantauan pesanan masuk, pembaruan status, dan pemotongan stok atomik (`FR-17` – `FR-19`)

## Menjalankan Secara Lokal

### 1. Siapkan Database MySQL
1. Jalankan **Apache & MySQL** di XAMPP / Laragon.
2. Buka **phpMyAdmin**, lalu impor file `apotekbersama.sql` (otomatis membuat database `apotekbersama`, 8 tabel, dan data awal).

### 2. Install & Jalankan Aplikasi
```bash
npm install
```
Buka 2 terminal:
- **Terminal 1 (Back-End API + MySQL):**
  ```bash
  npm run server
  ```
- **Terminal 2 (Front-End React + Vite):**
  ```bash
  npm run dev
  ```

Buka `http://localhost:5173` di browser. *(Jika MySQL belum dinyalakan, front-end tetap bisa berjalan dengan mode `localStorage`).*

### Akun Demo
- **Pelanggan:** `justin@email.com` / `pelanggan123`
- **Admin / Apoteker:** `admin@apotekbersama.id` / `admin123`
