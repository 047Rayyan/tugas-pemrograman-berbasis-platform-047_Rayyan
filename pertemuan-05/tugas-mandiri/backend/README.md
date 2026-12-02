# Product Inventory API — Pertemuan 5

API inventaris produk untuk latihan CRUD, validasi input dengan Zod, penanganan error, serta autentikasi JWT berbasis role.

## Teknologi

- Node.js ES Modules dan Express
- Prisma ORM dengan MySQL
- Zod, bcryptjs, dan jsonwebtoken
- Pengujian HTTP menggunakan `node:test` dan database palsu di memori (tidak membutuhkan MySQL)

## Struktur folder

```text
prisma/
  schema.prisma
  seed.js
src/
  app.js
  server.js
  errors.js
  auth.js
  middleware/validate.js
  product/
    product.routes.js
    product.controller.js
    product.validation.js
    product.service.js
test/
  api.test.js
package.json
.env.example
requests.http
```

`app.js` menerima database dan secret sebagai dependency; `server.js` bertanggung jawab menghubungkan Prisma dan membuka port. Susunan middleware mengikuti modul: CORS, parser JSON 16 KB, router, fallback 404, lalu error handler.

## Persiapan environment dan instalasi

Pastikan Node.js versi 18.14 atau lebih baru dan server MySQL lokal sudah tersedia. Dari direktori backend ini:

```sh
npm install
```

Salin template environment:

```powershell
Copy-Item .env.example .env
```

Edit `.env` dengan kredensial MySQL dan nama database latihan yang benar. Sebelum migrasi atau seed, periksa `DATABASE_URL` secara manual dan pastikan targetnya database latihan yang aman; aplikasi tidak menghapus database.

Buat JWT secret acak minimal 32 karakter. Contoh PowerShell:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Ganti nilai placeholder `JWT_SECRET` di `.env` dengan hasil tersebut. Jangan memakai placeholder atau mengirim secret/token ke repository.

## Prisma dan database

Setelah konfigurasi `.env` diverifikasi:

```sh
npm run prisma:generate
npm run db:migrate
npm run db:seed
```

`db:migrate` membuat migrasi baru jika dibutuhkan dan tidak dijalankan otomatis oleh server. Seed melakukan upsert tanpa memperbarui record demo yang sudah ada dan tidak menghapus record lain. Seed memeriksa bahwa `DATABASE_URL` menunjuk ke database MySQL bernama; tetap periksa targetnya sebelum menjalankan.

## Menjalankan server

```sh
npm start
```

Server aktif di `http://localhost:3000` (dapat diubah melalui `PORT`). Origin CORS default `http://localhost:5173` dan dapat diubah lewat `CORS_ORIGIN`.

## Autentikasi dan akun demo

Endpoint registrasi publik hanya membuat role `MAHASISWA`; mengirim field `role` ditolak. Password di-hash memakai bcryptjs. Token JWT beralgoritma HS256 berlaku selama satu jam. Role `MAHASISWA` dapat membaca produk, sedangkan operasi mutasi hanya dapat dilakukan `ADMIN`.

Akun lokal yang dibuat seed:

| Role | Email | Password |
| --- | --- | --- |
| ADMIN | `admin@example.test` | `Admin123!` |
| MAHASISWA | `mahasiswa@example.test` | `Mhs12345!` |

Ganti kredensial demo jika digunakan di lingkungan selain latihan lokal.

## Endpoint

Semua endpoint memakai prefix `/api/v1`. Response sukses baca/tulis memakai `{ "data": ... }`; error memakai `{ "message": ... }` (validasi juga memuat `errors`). `DELETE` mengembalikan 204 tanpa body.

| Method | Path | Akses | Hasil |
| --- | --- | --- | --- |
| POST | `/auth/register` | Publik | Registrasi MAHASISWA, 201 |
| POST | `/auth/login` | Publik | Login dan token JWT, 200 |
| GET | `/auth/me` | Token | Profil pengguna, 200 |
| GET | `/products` | Publik | Daftar produk, 200 |
| GET | `/products/:id` | Publik | Detail produk, 200 atau 404 |
| POST | `/products` | ADMIN | Membuat produk, 201 |
| PUT | `/products/:id` | ADMIN | Mengganti data produk, 200 atau 404 |
| DELETE | `/products/:id` | ADMIN | Menghapus produk, 204 atau 404 |

Status error: input tidak valid 400, tidak ditemukan 404, SKU unik duplikat 409, autentikasi tidak ada/tidak valid 401, role tidak sesuai 403, dan error internal 500 tanpa detail database atau stack trace.

Contoh:

```http
POST /api/v1/auth/login
Content-Type: application/json

{"email":"admin@example.test","password":"Admin123!"}
```

Gunakan token login pada header `Authorization: Bearer TOKEN`. Contoh request lengkap tersedia di [`requests.http`](./requests.http) untuk REST Client atau Thunder Client.

Field produk: `name` (trim, 3–100 karakter), `sku` (unik, 3–30 karakter), `category` (2–50 karakter), `price` dan `stock` (integer non-negatif), serta `description` opsional (maksimal 500 karakter). Field asing ditolak.

## Pengujian

```sh
npm test
```

Pengujian menjalankan Express melalui HTTP dengan database pengganti di memori. Pengujian tidak memerlukan MySQL, tidak menjalankan migrasi/seed, dan mencakup login, CRUD, validasi, duplikasi SKU, autentikasi, otorisasi, dan larangan registrasi role ADMIN.
