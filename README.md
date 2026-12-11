# Serah Terima F&B

Sistem stok dapur: penerimaan barang (dengan verifikasi), pengambilan groceries, tutup harian perishable, dan laporan dua bahasa (Indonesia / English).

## Alur

| Menu | Siapa | Isi |
|---|---|---|
| **Penerimaan** | Semua user | Satu penerimaan berisi banyak barang + banyak foto (surat jalan, barang). Stok langsung bertambah. Barang yang belum ada bisa diketik manual. |
| **Verifikasi** | Admin, F&B Staff, Health & Nutrition Coordinator, Head of GA | Cek jumlah aktual (koreksi otomatis ke stok) dan tentukan jenis barang baru (perishable / groceries). |
| **Pengambilan** | Semua user | Groceries keluar: banyak barang sekaligus, siapa, kapan, keperluan. Stok tidak boleh minus. |
| **Tutup Harian** | Semua user (batal: supervisor) | Perishable: isi sisa disimpan & dibuang; sisanya dihitung terpakai. Sisa jadi stok besok. |
| **Laporan** | Admin & supervisor | Penerimaan, pengambilan, pemakaian perishable, stok. Unduh CSV sesuai bahasa yang dipilih. |
| **User / Barang / Supplier** | Admin | Kelola akun, master barang (jenis, satuan, stok minimum), supplier. |

Stok dihitung dari tabel `stock_movements` (setiap penerimaan, koreksi, pengambilan, pemakaian, dan buang tercatat), jadi riwayatnya selalu bisa ditelusuri.

## Teknologi

Next.js 16 (App Router) · Postgres (Neon) via Drizzle ORM · Vercel Blob untuk foto · login username + password (cookie JWT).

## Deploy ke Vercel

1. **Import repo**: di [vercel.com/new](https://vercel.com/new), pilih repo `Serah_Terima_FnB`, lalu klik **Deploy**. Deploy pertama akan **gagal** karena database belum ada. Itu normal.
2. **Database**: buka project → tab **Storage** → **Create Database** → pilih **Neon (Postgres)** dengan region **Singapore (aws-ap-southeast-1)** → hubungkan ke project ini (centang Production, Preview, Development). Vercel otomatis menambahkan `DATABASE_URL`. Server aplikasi diatur berjalan di Singapura (`vercel.json` → `sin1`), jadi database harus di region yang sama supaya cepat.
3. **Penyimpanan foto**: tab **Storage** → **Create** → **Blob** → pilih akses **Private** → hubungkan ke project. Vercel otomatis menambahkan `BLOB_READ_WRITE_TOKEN`.
4. **Secret login**: **Settings → Environment Variables** → tambah `AUTH_SECRET` berisi teks acak panjang. Contoh cara membuatnya di Terminal:
   ```bash
   openssl rand -base64 32
   ```
5. **Redeploy**: tab **Deployments** → titik tiga di deploy terakhir → **Redeploy**. Saat build, tabel database dibuat otomatis (`scripts/migrate.ts`).
6. **Buat Admin**: buka URL aplikasi. Karena belum ada user, aplikasi membuka halaman **Pengaturan Awal**. Buat akun Admin (Dept GA) **segera setelah deploy**, lalu buat akun lain dari menu **User**.

Setiap `git push` ke branch `main` akan otomatis di-deploy ulang oleh Vercel.

> Jika store Blob dibuat sebagai **Public**, tambahkan env `BLOB_ACCESS=public`. Dengan Private (disarankan), foto hanya bisa dibuka oleh user yang login.

## Menjalankan di komputer

Tanpa `DATABASE_URL`, aplikasi memakai PGlite (Postgres lokal) di folder `.data.nosync/`, dan foto disimpan di `.data.nosync/uploads`.

```bash
npm install
```

```bash
npm run db:migrate
```

```bash
npm run dev
```

Buka http://localhost:3000. Untuk memakai database Neon dari komputer, salin `.env.example` ke `.env.local` dan isi `DATABASE_URL`.

## Mengubah struktur database

Ubah `src/db/schema.ts`, lalu buat file migrasi baru dan commit folder `drizzle/`:

```bash
npm run db:generate
```
