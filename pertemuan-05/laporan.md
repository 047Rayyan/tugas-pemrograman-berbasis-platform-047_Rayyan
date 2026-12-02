# Draft Laporan Praktikum Pertemuan 5 — CRUD, Validasi & Error

## Tujuan

Menerapkan API inventaris produk dengan operasi CRUD, validasi data dari client, bentuk error yang konsisten, dan kontrol akses berbasis JWT. Praktikum juga memisahkan konfigurasi server dari aplikasi agar endpoint dapat diuji tanpa mengubah database MySQL.

## Implementasi

Source implementasi berada di `pertemuan-05/tugas-mandiri/backend/`.

- **CRUD produk:** daftar dan detail dapat dibaca; ADMIN dapat membuat, memperbarui, dan menghapus produk. Response mengikuti `{ data }`; penghapusan sukses berstatus 204 tanpa body.
- **Validasi:** `product.validation.js` memakai Zod untuk ID dan field produk. Skema body menggunakan `.strict()`, nama di-trim, dan harga/stok wajib integer non-negatif. `validate.js` meneruskan kegagalan validasi ke error handler.
- **Error:** `asyncRoute` meneruskan rejection Promise. Error handler memetakan Zod ke 400, Prisma P2002 ke 409, P2025 ke 404, serta tidak membocorkan detail internal pada 500.
- **Autentikasi:** password di-hash dengan bcryptjs, login menerbitkan JWT HS256, dan middleware membatasi mutasi untuk ADMIN. Registrasi publik hanya menetapkan role MAHASISWA.
- **Database/seed:** Prisma menggunakan MySQL. Seed memakai upsert yang tidak menimpa data yang telah ada. Migrasi dan seed tidak dijalankan selama pengerjaan laporan ini.

## Menjalankan

Setelah meninjau dan mengisi `.env` dengan database latihan yang benar serta JWT secret acak minimal 32 karakter:

```sh
npm install
npm run prisma:generate
npm run db:migrate
npm run db:seed
npm start
```

Pengujian non-destruktif memakai database palsu di memori:

```sh
npm test
```

## Skenario pengujian

Tes otomatis mengirim request HTTP kepada app dengan penyimpanan pengganti di memori. Dengan demikian tes tidak memverifikasi koneksi maupun perilaku integrasi MySQL.

| Skenario | Hasil yang diharapkan | Hasil aktual |
| --- | --- | --- |
| Login ADMIN berhasil | 200 dan token | Lulus pada `npm test` (database palsu) |
| Create produk | 201 | Lulus pada `npm test` (database palsu) |
| Read daftar produk | 200 | Lulus pada `npm test` (database palsu) |
| Read detail produk | 200 | Lulus pada `npm test` (database palsu) |
| Update produk | 200 | Lulus pada `npm test` (database palsu) |
| Delete produk | 204 tanpa body | Lulus pada `npm test` (database palsu) |
| Read produk setelah delete | 404 | Lulus pada `npm test` (database palsu) |
| Input tidak valid / field asing | 400 | Lulus pada `npm test` (database palsu) |
| SKU duplikat | 409 | Lulus pada `npm test` (database palsu) |
| Mutasi tanpa token | 401 | Lulus pada `npm test` (database palsu) |
| Mutasi oleh MAHASISWA | 403 | Lulus pada `npm test` (database palsu) |
| Registrasi dengan role ADMIN | 400 | Lulus pada `npm test` (database palsu) |

Pemeriksaan Prisma `npm run prisma:generate` dan `npx prisma validate` juga lulus. Migrasi, seed, dan pengujian integrasi MySQL belum dilakukan; lakukan hanya setelah target database diverifikasi.
