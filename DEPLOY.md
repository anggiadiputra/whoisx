# Panduan Install & Deploy ke Cloudflare

Panduan ini menjelaskan cara menjalankan aplikasi di komputer sendiri dan cara memasangnya di Cloudflare,
baik untuk deployment baru dari nol maupun untuk update rutin.

## Daftar isi

1. [Gambaran singkat](#1-gambaran-singkat)
2. [Prasyarat](#2-prasyarat)
3. [Menjalankan di komputer sendiri](#3-menjalankan-di-komputer-sendiri)
4. [Deploy pertama kali ke Cloudflare](#4-deploy-pertama-kali-ke-cloudflare)
5. [Pengaturan awal setelah deploy](#5-pengaturan-awal-setelah-deploy)
6. [Update & deploy ulang](#6-update--deploy-ulang)
7. [Menambah deployment kedua (akun/database lain)](#7-menambah-deployment-kedua-akundatabase-lain)
8. [Deploy otomatis dari GitHub (opsional)](#8-deploy-otomatis-dari-github-opsional)
9. [Referensi variabel & secret](#9-referensi-variabel--secret)
10. [Mengatasi masalah](#10-mengatasi-masalah)
11. [Ringkasan perintah](#11-ringkasan-perintah)

---

## 1. Gambaran singkat

| Bagian | Teknologi |
|---|---|
| Aplikasi | Next.js 15, dijalankan di **Cloudflare Workers** lewat [OpenNext](https://opennext.js.org/cloudflare) |
| Database | **Cloudflare D1** (SQLite), terhubung ke Worker sebagai binding `DB` |
| Jadwal | **Cron Trigger** setiap hari 08.00 WIB untuk pengingat WhatsApp (`worker.ts`) |
| Login | NextAuth (email + kata sandi), butuh secret `NEXTAUTH_SECRET` |

Semua konfigurasi Cloudflare ada di **`wrangler.jsonc`**. Saat ini ada dua deployment di file itu:

| Deployment | Worker | Database D1 | Alamat | Perintah |
|---|---|---|---|---|
| Utama (NAON LABS) | `assetdev` | `assetdev` | https://assetdev.naon.id | `npm run deploy` |
| Diurusin ID (`env.diurusin`) | `whoisx` | `whoisx` | https://asset.diurusin.id | `npm run deploy:diurusin` |

---

## 2. Prasyarat

- **Node.js 20 atau lebih baru** dan npm. Cek dengan `node -v`.
- **Git**.
- **Akun Cloudflare** dengan paket **Workers Paid** (mulai USD 5/bulan). Paket Free tidak cukup: hashing kata sandi
  saat login butuh waktu CPU lebih dari batas paket Free, sehingga login akan gagal.
- Kalau ingin memakai domain sendiri: domain itu sudah dikelola di akun Cloudflare yang sama (DNS-nya di Cloudflare).
- Opsional: akun [Fonnte](https://fonnte.com) untuk notifikasi WhatsApp.

---

## 3. Menjalankan di komputer sendiri

```bash
git clone https://github.com/anggiadiputra/whoisx.git
cd whoisx
npm install
```

`npm install` sekaligus menjalankan `prisma generate`.

### 3.1 Siapkan variabel lokal

Buat dua file berikut (keduanya sudah diabaikan git, jangan di-commit):

**`.env.local`** — dipakai `npm run dev`:

```bash
NEXTAUTH_SECRET="isi-dengan-string-acak-panjang"
NEXTAUTH_URL="http://localhost:3000"
```

**`.dev.vars`** — dipakai `npm run preview` (runtime Workers di komputer sendiri). Salin dari contoh:

```bash
cp .dev.vars.example .dev.vars
```

Lalu ganti `NEXTAUTH_SECRET` di dalamnya. String acak bisa dibuat dengan:

```bash
openssl rand -base64 32
```

### 3.2 Siapkan database lokal

Database lokal disimpan wrangler di folder `.wrangler/`.

```bash
npm run db:migrate:local
npm run db:seed
```

`db:seed` membuat tiga akun contoh (hanya untuk lokal): `admin@example.com`, `staff@example.com` dan
`finance@example.com`, semuanya dengan kata sandi `password123`.

### 3.3 Jalankan

```bash
npm run dev       # http://localhost:3000
npm test          # unit test
npm run lint      # pemeriksaan kode
```

Untuk mencoba persis seperti di Cloudflare (runtime Workers):

```bash
npm run preview   # http://localhost:8787
```

> **Penting:** hentikan `npm run dev` sebelum menjalankan `npm run preview`, `npm run deploy` atau build lain.
> Keduanya memakai folder `.next` yang sama dan build bisa gagal (lihat [bagian 10](#10-mengatasi-masalah)).

---

## 4. Deploy pertama kali ke Cloudflare

Langkah ini untuk memasang aplikasi di akun Cloudflare yang **belum** punya Worker dan database untuk aplikasi ini.
Kalau hanya ingin memperbarui deployment yang sudah ada, langsung ke [bagian 6](#6-update--deploy-ulang).

### 4.1 Login ke Cloudflare

```bash
npx wrangler login
npx wrangler whoami
```

`whoami` menampilkan **Account ID**. Catat, dipakai di langkah 4.3.

### 4.2 Buat database D1

```bash
npx wrangler d1 create nama-database
```

Output-nya berisi `database_id`. Catat juga.

### 4.3 Sesuaikan `wrangler.jsonc`

Ubah bagian atas file (deployment utama) dengan nilai milik kamu:

```jsonc
{
  "name": "nama-worker",                 // nama Worker, mis. "assetku"
  "account_id": "ACCOUNT_ID_KAMU",       // dari `wrangler whoami`
  "main": "worker.ts",                   // jangan diubah
  // ...
  "services": [
    {
      "binding": "WORKER_SELF_REFERENCE",
      "service": "nama-worker"           // HARUS sama dengan "name" di atas
    }
  ],
  "d1_databases": [
    {
      "binding": "DB",                   // jangan diubah
      "database_name": "nama-database",  // dari langkah 4.2
      "database_id": "DATABASE_ID_KAMU", // dari langkah 4.2
      "migrations_dir": "migrations"
    }
  ],
  "vars": {
    "NEXTAUTH_URL": "https://alamat-aplikasi-kamu"  // alamat yang dibuka pengguna (tanpa / di akhir)
  },
  "triggers": {
    "crons": ["0 1 * * *"]               // 01.00 UTC = 08.00 WIB
  }
}
```

Belum punya domain? Isi `NEXTAUTH_URL` dengan alamat `workers.dev` (format
`https://nama-worker.<subdomain-akun>.workers.dev`, terlihat setelah deploy pertama), lalu ganti setelah
domain dipasang (langkah 4.7).

Kalau kamu memakai akun ini **hanya** untuk satu deployment, hapus blok `"env": { "diurusin": … }` atau biarkan saja
(blok itu hanya dipakai oleh perintah dengan `--env diurusin`).

### 4.4 Buat tabel di database

```bash
npm run db:migrate:remote
```

Jawab `Y` saat ditanya. Semua file di `migrations/` akan dijalankan berurutan.

### 4.5 Deploy

```bash
npm run deploy
```

Perintah ini membangun aplikasi (termasuk lint dan typecheck) lalu mengunggahnya. Di akhir output pastikan ada:

```
Deployed nama-worker triggers
  https://nama-worker.xxx.workers.dev
  schedule: 0 1 * * *
```

Peringatan `Multiple environments are defined…` boleh diabaikan.

### 4.6 Pasang secret `NEXTAUTH_SECRET`

```bash
openssl rand -base64 32                 # buat string acak, salin hasilnya
npx wrangler secret put NEXTAUTH_SECRET # tempel saat diminta
```

Secret langsung aktif tanpa deploy ulang. **Simpan nilainya di tempat aman** (password manager) dan
**jangan pernah menggantinya** tanpa rencana: secret ini juga menjadi kunci enkripsi kata sandi server/website
yang tersimpan (lihat [bagian 9](#9-referensi-variabel--secret)).

### 4.7 Pasang domain sendiri (opsional)

1. Buka **Cloudflare Dashboard → Workers & Pages →** pilih Worker kamu **→ Settings → Domains & Routes → Add →
   Custom domain**.
2. Isi domain, mis. `asset.contoh.id`, lalu simpan. Cloudflare membuat DNS dan sertifikat SSL otomatis.
3. Ganti `NEXTAUTH_URL` di `wrangler.jsonc` menjadi `https://asset.contoh.id`, lalu deploy ulang:

   ```bash
   npm run deploy
   ```

`NEXTAUTH_URL` harus sama dengan alamat yang dibuka pengguna. Kalau berbeda, setelah keluar (logout) pengguna
akan dilempar ke alamat lain.

### 4.8 Buat admin pertama

Akun yang mendaftar sendiri selalu menjadi **STAFF**. Untuk admin pertama:

1. Buka `https://alamat-aplikasi-kamu/auth/signup` dan daftar.
2. Jadikan akun itu admin (email ditulis **huruf kecil**):

   ```bash
   npx wrangler d1 execute DB --remote --command "UPDATE users SET role = 'ADMIN' WHERE email = 'kamu@contoh.com'"
   ```

3. Pastikan output menunjukkan `"changes": 1`. Cek dengan:

   ```bash
   npx wrangler d1 execute DB --remote --command "SELECT email, role, status FROM users"
   ```

Peran langsung berlaku tanpa perlu login ulang. Admin berikutnya cukup diatur dari menu **Pengguna**.

---

## 5. Pengaturan awal setelah deploy

Masuk sebagai admin, lalu buka **Pengaturan**:

| Tab | Yang perlu diatur |
|---|---|
| **Umum** | Nama aplikasi. |
| **Keamanan** | Matikan **Pendaftaran publik** setelah semua akun dibuat (akun baru lalu ditambah dari menu Pengguna). Opsional: **Cloudflare Turnstile** untuk perlindungan bot di halaman masuk. Buat widget di Cloudflare Dashboard → Turnstile → Add widget (tambahkan hostname aplikasi), tempel site key + secret key, selesaikan pengecekan, lalu simpan. |
| **WhatsApp** | Token API Fonnte dan nomor tujuan (pisahkan dengan koma untuk beberapa nomor), aktifkan, lalu klik **Kirim pesan tes**. Token disimpan di server dan tidak ditampilkan lagi. |
| **Notifikasi** | Pilih jenis notifikasi dan batas hari pengingat. Klik **Lihat pesan pengingat hari ini** untuk melihat isi pesan tanpa mengirim. |

Pengingat harian otomatis dikirim **jam 08.00 WIB** kalau ada domain atau server yang jatuh tempo pada hari itu.

---

## 6. Update & deploy ulang

Setiap ada perubahan kode:

```bash
git pull
npm install                 # kalau package.json berubah
npm run db:migrate:remote   # kalau ada file baru di migrations/ (aman dijalankan walau tidak ada)
npm run deploy
```

Untuk deployment Diurusin, ganti dua perintah terakhir dengan:

```bash
npm run db:migrate:diurusin
npm run deploy:diurusin
```

Atau sekaligus keduanya:

```bash
npm run db:migrate:remote && npm run db:migrate:diurusin && npm run deploy && npm run deploy:diurusin
```

> Jalankan **migrasi dulu, baru deploy**. Kode baru bisa membutuhkan kolom atau tabel yang dibuat oleh migrasi.

### Mengubah struktur database

Prisma Migrate tidak bisa langsung ke D1. Setelah mengubah `prisma/schema.prisma`:

```bash
npx wrangler d1 migrations create DB jelaskan_perubahannya
npx prisma migrate diff --from-local-d1 --to-schema-datamodel prisma/schema.prisma --script \
  --output migrations/<file yang baru dibuat wrangler>.sql
npm run db:migrate:local    # coba di lokal dulu
```

Setelah dicek, commit file migrasinya, lalu jalankan langkah update di atas.

---

## 7. Menambah deployment kedua (akun/database lain)

Contohnya deployment Diurusin ID (`env.diurusin` di `wrangler.jsonc`). Untuk menambah yang baru, mis. `klienbaru`:

1. Login ke akun Cloudflare tujuan (`npx wrangler login`) dan buat database:
   `npx wrangler d1 create nama-database-baru`.
2. Tambahkan blok di dalam `"env"` pada `wrangler.jsonc`:

   ```jsonc
   "klienbaru": {
     "name": "nama-worker-baru",
     "account_id": "ACCOUNT_ID_AKUN_TUJUAN",
     "services": [
       { "binding": "WORKER_SELF_REFERENCE", "service": "nama-worker-baru" }
     ],
     "d1_databases": [
       {
         "binding": "DB",
         "database_name": "nama-database-baru",
         "database_id": "DATABASE_ID_BARU",
         "migrations_dir": "migrations"
       }
     ],
     "triggers": { "crons": ["0 1 * * *"] },
     "vars": { "NEXTAUTH_URL": "https://alamat-klien-baru" }
   }
   ```

   `services`, `d1_databases` dan `vars` **tidak diwarisi** dari bagian atas, jadi harus ditulis lengkap.
   `triggers` sebenarnya ikut diwarisi, tapi ditulis ulang supaya jadwalnya jelas terlihat per deployment.
3. Tambahkan skrip di `package.json` (meniru yang `diurusin`):

   ```json
   "db:migrate:klienbaru": "wrangler d1 migrations apply DB --remote --env klienbaru",
   "deploy:klienbaru": "opennextjs-cloudflare build && opennextjs-cloudflare deploy --env klienbaru"
   ```

4. Jalankan langkah 4.4 sampai 4.8 dengan tambahan `--env klienbaru` di setiap perintah `wrangler`, mis.:

   ```bash
   npm run db:migrate:klienbaru
   npm run deploy:klienbaru
   npx wrangler secret put NEXTAUTH_SECRET --env klienbaru
   npx wrangler d1 execute DB --remote --env klienbaru --command "UPDATE users SET role = 'ADMIN' WHERE email = '…'"
   ```

> **Selalu cek `--env`.** Tanpa flag itu, perintah `wrangler` mengenai deployment utama (`assetdev`).

Setiap deployment punya database, pengguna dan pengaturan sendiri-sendiri.

---

## 8. Deploy otomatis dari GitHub (opsional)

Cloudflare bisa build dan deploy sendiri setiap kali ada push ke `master` (fitur **Workers Builds**).

1. Cloudflare Dashboard → **Workers & Pages →** pilih Worker **→ Settings → Build → Connect** ke repo GitHub.
2. Isi:

   | Kolom | Deployment utama | Deployment `diurusin` |
   |---|---|---|
   | Branch | `master` | `master` |
   | Build command | `npx opennextjs-cloudflare build` | `npx opennextjs-cloudflare build` |
   | Deploy command | `npm run db:migrate:remote && npx wrangler deploy` | `npm run db:migrate:diurusin && npx wrangler deploy --env diurusin` |

3. `NEXTAUTH_SECRET` tetap dipasang sebagai secret Worker (langkah 4.6); tidak perlu ditaruh di pengaturan build.

Kalau Workers Builds aktif, `npm run deploy` dari komputer tetap bisa dipakai kapan saja.

---

## 9. Referensi variabel & secret

| Nama | Jenis | Diatur di | Keterangan |
|---|---|---|---|
| `NEXTAUTH_SECRET` | Secret Worker | `wrangler secret put` | Wajib. Menandatangani sesi login, menurunkan token Cron, dan menjadi kunci enkripsi kata sandi server/website. **Jangan diganti**: kalau diganti, semua orang keluar dan kata sandi server/website yang tersimpan tidak bisa dibaca lagi (tampil kosong, harus diisi ulang). |
| `NEXTAUTH_URL` | Variabel | `wrangler.jsonc` → `vars` | Alamat publik aplikasi. Harus sama dengan domain yang dibuka pengguna. |
| `DB` | Binding D1 | `wrangler.jsonc` → `d1_databases` | Database aplikasi. Nama binding jangan diubah. |
| `WORKER_SELF_REFERENCE` | Binding service | `wrangler.jsonc` → `services` | Dibutuhkan OpenNext. `service` harus sama dengan `name` Worker. |
| Token Fonnte, nomor WhatsApp | Data aplikasi | Menu Pengaturan → WhatsApp | Disimpan di database (tabel `app_settings`). |
| Site key & secret key Turnstile | Data aplikasi | Menu Pengaturan → Keamanan | Disimpan di database. |

File lokal yang **tidak boleh** di-commit: `.env`, `.env.local`, `.dev.vars` (sudah ada di `.gitignore`).

---

## 10. Mengatasi masalah

### Melihat log produksi

```bash
npx wrangler tail                 # deployment utama
npx wrangler tail --env diurusin  # deployment Diurusin
```

Biarkan berjalan, buka halaman yang bermasalah, lalu lihat pesan error yang muncul. `Ctrl + C` untuk berhenti.
Log juga bisa dilihat di Dashboard → Worker → **Logs**.

### Build gagal: `Invariant: no direct app page entry found for /_not-found`

`npm run dev` masih berjalan dan menulis ke folder `.next` yang sama. Hentikan dev server, lalu:

```bash
rm -rf .next
npm run deploy
```

### Build gagal karena lint atau TypeScript

Build sengaja berhenti kalau ada error kode. Jalankan `npm run lint` dan `npx tsc --noEmit` untuk melihat detailnya,
perbaiki, lalu deploy ulang.

### Login gagal / error di halaman masuk

- Paket Cloudflare masih **Free**: login melebihi batas CPU. Upgrade ke Workers Paid.
- `NEXTAUTH_SECRET` belum dipasang: jalankan langkah 4.6.
- Pesan "Akunmu sedang nonaktif": status akun SUSPENDED/INACTIVE, aktifkan dari menu Pengguna.

### Setelah logout pindah ke alamat lain

`NEXTAUTH_URL` tidak sama dengan domain yang dipakai. Perbaiki di `wrangler.jsonc`, lalu deploy ulang.

### Terkunci karena Turnstile

Kalau key Turnstile salah dan tidak ada yang bisa masuk, matikan lewat database:

```bash
npx wrangler d1 execute DB --remote --command "UPDATE app_settings SET value = 'false' WHERE key = 'turnstileEnabled'"
```

(Tambahkan `--env diurusin` untuk deployment Diurusin.)

### Tidak ada admin yang bisa masuk

Jadikan akun lain admin langsung lewat database (langkah 4.8, poin 2). Aplikasi sendiri mencegah admin aktif
terakhir diturunkan, di-suspend atau dihapus.

### Pengingat WhatsApp tidak terkirim

1. Pastikan di output deploy ada `schedule: 0 1 * * *`.
2. Di Pengaturan → WhatsApp: notifikasi aktif, token dan nomor terisi, **Kirim pesan tes** berhasil.
3. Di Pengaturan → Notifikasi: **Pengingat harian kedaluwarsa** aktif, dan **Lihat pesan pengingat hari ini**
   menampilkan isi (kalau kosong, memang tidak ada yang jatuh tempo hari itu).
4. Lihat log sekitar jam 08.00 WIB (`npx wrangler tail`), cari baris `Expiry reminder:`.

Untuk mencoba jadwal Cron di komputer sendiri:

```bash
npx opennextjs-cloudflare build
npx wrangler dev --test-scheduled
# di terminal lain:
curl "http://localhost:8787/__scheduled?cron=0+1+*+*+*"
```

### Error 500 dan log berisi "Worker's code had hung"

Sudah diperbaiki di kode (satu koneksi Prisma per request). Kalau muncul lagi setelah mengubah kode, periksa apakah
ada objek atau promise yang disimpan di variabel global dan dipakai bersama antar-request.

---

## 11. Ringkasan perintah

| Tujuan | Perintah |
|---|---|
| Install dependensi | `npm install` |
| Dev server lokal | `npm run dev` |
| Uji runtime Workers lokal | `npm run preview` |
| Test / lint | `npm test` / `npm run lint` |
| Migrasi database lokal | `npm run db:migrate:local` |
| Akun contoh lokal | `npm run db:seed` |
| Migrasi produksi (utama / Diurusin) | `npm run db:migrate:remote` / `npm run db:migrate:diurusin` |
| Deploy (utama / Diurusin) | `npm run deploy` / `npm run deploy:diurusin` |
| Pasang secret | `npx wrangler secret put NEXTAUTH_SECRET [--env diurusin]` |
| Query database produksi | `npx wrangler d1 execute DB --remote [--env diurusin] --command "…"` |
| Log produksi | `npx wrangler tail [--env diurusin]` |
