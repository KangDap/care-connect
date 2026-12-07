# CareConnect

[![Continuous Integration](https://github.com/KangDap/care-connect/actions/workflows/ci.yml/badge.svg)](https://github.com/KangDap/care-connect/actions/workflows/ci.yml)
![Build](https://img.shields.io/badge/Build-Success-brightgreen)
![Unit Test](https://img.shields.io/badge/Unit%20Testing-Vitest-blue)
![Framework](https://img.shields.io/badge/Framework-Next.js-black)
![Database](https://img.shields.io/badge/Database-PostgreSQL-blue)

---

## Deskripsi Project

**CareConnect** adalah aplikasi web yang dirancang untuk mendukung layanan kesehatan mental, pelaporan kasus, forum komunitas, dan donasi online dalam satu platform terintegrasi.

Aplikasi ini dikembangkan untuk membantu pengguna mendapatkan akses bantuan psikologis secara lebih mudah, membuat laporan terkait kasus kekerasan atau permasalahan personal, berdiskusi dalam komunitas yang aman, serta memberikan dukungan melalui fitur donasi.

CareConnect memiliki tiga role utama, yaitu **User**, **Psychologist**, dan **Admin**. Setiap role memiliki akses dan kebutuhan yang berbeda sesuai dengan alur penggunaan aplikasi.

---

## Tujuan Project

CareConnect dikembangkan dengan tujuan untuk:

1. Menyediakan platform konsultasi psikologis secara online.
2. Memudahkan pengguna dalam membuat dan melacak laporan kasus.
3. Menyediakan forum komunitas yang aman untuk berbagi cerita dan dukungan.
4. Memfasilitasi donasi untuk mendukung korban atau pengembangan platform.
5. Membantu admin dan psikolog mengelola data melalui dashboard.
6. Mengintegrasikan fitur analisis berbasis AI untuk membantu admin memahami pola laporan.

---

## Fitur Utama

### 1. Authentication

Fitur autentikasi digunakan untuk mengelola akses pengguna ke dalam aplikasi.

Fitur yang tersedia:

- Register menggunakan email dan password
- Login menggunakan email dan password
- Login menggunakan Google SSO
- Logout
- Reset password
- Email verification
- Session management
- Role-based access control

Role pengguna:

- `USER`
- `PSYCHOLOGIST`
- `ADMIN`

---

### 2. Profile Management

Pengguna dapat mengelola profil pribadi melalui halaman profile.

Data yang dapat dikelola:

- Username
- Bio
- Nomor telepon
- Gender
- Tanggal lahir
- Foto profil
- Password

Fitur ini membantu pengguna memperbarui informasi akun sesuai kebutuhan.

---

### 3. Consultation

Fitur konsultasi memungkinkan pengguna membuat jadwal konsultasi dengan psikolog.

Fitur yang tersedia:

- Melihat slot jadwal konsultasi
- Memilih tanggal dan waktu konsultasi
- Membuat konsultasi baru
- Upload dokumen pendukung
- Mode anonim
- Penjadwalan otomatis dengan psikolog yang tersedia
- Riwayat konsultasi
- Dashboard konsultasi

Sistem akan mengecek ketersediaan jadwal psikolog sebelum konsultasi dibuat.

---

### 4. Consultation Chat

Setelah konsultasi dibuat, pengguna dan psikolog dapat berkomunikasi melalui ruang chat konsultasi.

Fitur yang tersedia:

- Mengirim pesan teks
- Mengirim file atau media
- Reply pesan
- Mode anonim
- Riwayat chat
- Validasi akses hanya untuk peserta konsultasi
- Room chat memiliki batas waktu aktif

---

### 5. Report / Pelaporan Kasus

Pengguna dapat membuat laporan terkait kejadian atau kasus tertentu.

Kategori laporan:

- `PHYSICAL`
- `SEXUAL`
- `PSYCHOLOGICAL`
- `OTHER`

Fitur laporan:

- Membuat laporan baru
- Mengisi judul, kategori, lokasi, tanggal, dan deskripsi kejadian
- Upload evidence atau bukti pendukung
- Mode anonim
- Tracking status laporan
- Public report
- Search dan filter laporan
- Admin dapat mengelola status laporan

---

### 6. Community Chat

CareConnect menyediakan forum komunitas sebagai ruang aman untuk pengguna saling berbagi dan mendukung.

Fitur komunitas:

- Melihat daftar channel
- Join channel
- Leave channel
- Mengirim pesan
- Mengirim media
- Mode anonim
- Unread count
- System message untuk aktivitas penting
- Moderasi user
- Kick atau ban user
- Change role member

Role dalam komunitas:

- `OWNER`
- `MODERATOR`
- `MEMBER`
- `BANNED`

---

### 7. Donation

CareConnect memiliki fitur donasi online yang terintegrasi dengan Midtrans.

Jenis donasi:

- Donasi untuk laporan tertentu
- Donasi untuk platform

Fitur donasi:

- Membuat donasi
- Memilih metode pembayaran
- Mendapatkan Snap Token dari Midtrans
- Melihat riwayat donasi
- Update status pembayaran melalui webhook Midtrans

Metode pembayaran:

- `BANK_TRANSFER`
- `CREDIT_CARD`
- `EWALLET`
- `QRIS`

---

### 8. Dashboard

CareConnect menyediakan dashboard berdasarkan role pengguna.

#### User Dashboard

Digunakan oleh pengguna umum untuk melihat:

- Riwayat konsultasi
- Tracking laporan
- Riwayat donasi
- Akses ke fitur utama pengguna

#### Psychologist Dashboard

Digunakan oleh psikolog untuk mengelola:

- Jadwal konsultasi
- Konsultasi yang ditugaskan
- Chat dengan user
- Riwayat konsultasi

#### Admin Dashboard

Digunakan oleh admin untuk mengelola:

- Data user
- Data laporan
- Data konsultasi
- Data donasi
- Jadwal psikolog
- Community chat
- Moderasi user
- Statistik aplikasi
- AI analysis

---

### 9. AI Analysis

CareConnect memiliki fitur AI Analysis yang membantu admin menganalisis data laporan.

Fitur AI Analysis:

- Analisis seluruh laporan
- Analisis laporan tertentu
- Mengirim data laporan ke endpoint AI
- Menggunakan kolom teks seperti `title` dan `description`
- Menampilkan hasil analisis untuk membantu insight admin

Fitur ini digunakan sebagai alat bantu analisis, bukan sebagai pengganti keputusan manusia.

---

## Tech Stack

### Frontend

- Next.js
- React
- TypeScript
- Tailwind CSS

### Backend

- Next.js API Route
- Prisma ORM
- Better Auth

### Database

- PostgreSQL

### Storage

- Supabase Storage

### Payment Gateway

- Midtrans

### Testing & CI

- Vitest
- V8 Coverage
- GitHub Actions
- ESLint
- Prettier

---

## Struktur Folder

```bash
care-connect/
├── src/
│   ├── app/
│   │   ├── api/
│   │   ├── dashboard/
│   │   ├── consultation/
│   │   ├── consultation-chat/
│   │   ├── donation/
│   │   ├── profile/
│   │   ├── publicreports/
│   │   └── report/
│   │
│   ├── components/
│   │
│   ├── lib/
│   │   ├── api/
│   │   ├── auth/
│   │   ├── email/
│   │   ├── api-response.ts
│   │   ├── error.ts
│   │   ├── prisma.ts
│   │   └── supabase.ts
│   │
│   ├── modules/
│   │   ├── community-chat/
│   │   ├── consultation/
│   │   ├── consultation-chat/
│   │   ├── donation/
│   │   └── report/
│   │
│   └── generated/
│
├── prisma/
│   └── schema.prisma
│
├── tests/
│   ├── lib/
│   ├── modules/
│   └── routes/
│
├── .github/
│   └── workflows/
│
├── package.json
├── tsconfig.json
├── vitest.config.ts
└── README.md
```
---

## Cara Menjalankan Aplikasi

### Prasyarat

- Node.js 22 atau lebih baru dan npm
- Git
- Database PostgreSQL (Supabase atau PostgreSQL lokal)
- Python 3.11 (untuk AI service)

> Pengguna macOS: simpan project di luar folder iCloud (misalnya `~/Projects/care-connect`), karena iCloud dapat merusak `node_modules` dan virtual environment Python.

### 1. Clone repository dan install dependencies

```bash
git clone https://github.com/KangDap/care-connect.git
cd care-connect
npm ci
```

`npm ci` otomatis menjalankan `prisma generate`.

### 2. Siapkan file `.env`

```bash
cp .env.example .env
```

Variabel yang wajib diisi untuk menjalankan aplikasi di lokal:

| Variabel | Keterangan |
|---|---|
| `DATABASE_URL` | URL PostgreSQL (pooling) |
| `DIRECT_URL` | URL PostgreSQL langsung, untuk migrasi |
| `BETTER_AUTH_SECRET` | String acak minimal 32 karakter |
| `BETTER_AUTH_URL` | `http://localhost:3000` |
| `NEXT_PUBLIC_REGISTRATION_ENABLED` | `true` (login email/Google) atau `false` (login SSO PAuS) |
| `NEXT_PUBLIC_PAYMENT_ENABLED` | `true` jika ingin menampilkan fitur donasi |
| `FILESYSTEM_DISK` | `supabase` (isi `NEXT_PUBLIC_SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY`) atau `s3` (isi variabel `AWS_*`) |
| `AI_SERVICE_URL` | `http://localhost:8000` |
| `AI_SERVICE_API_KEY` | Wajib diisi (nilai bebas untuk lokal), jika kosong fitur AI tidak berjalan |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_USERNAME`, `SEED_ADMIN_NAME`, `SEED_ADMIN_PASSWORD` | Data akun admin awal |

Variabel opsional: `SMTP_*`, `GOOGLE_CLIENT_*`, `MIDTRANS_*`, `PAUS_*`.

> File `.env` tidak boleh di-commit.

### 3. Migrasi database dan buat akun admin

```bash
npx prisma migrate deploy
node ./prisma/seed.mjs
```

### 4. Jalankan aplikasi

```bash
npm run dev
```

Buka `http://localhost:3000`.

### 5. Jalankan AI Service

Buka terminal baru:

```bash
cd src/app/ai-services
python3.11 -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
python api.py
```

AI service berjalan di `http://localhost:8000` (cek di `http://localhost:8000/health`).

### Akun Dummy

| Role | Cara mendapatkan |
|---|---|
| Admin | Dibuat oleh `seed.mjs` dari variabel `SEED_ADMIN_*` |
| User | Register di halaman login (`NEXT_PUBLIC_REGISTRATION_ENABLED=true`) |
| Psychologist | Register seperti user, lalu admin mengubah role menjadi `PSYCHOLOGIST` di Dashboard Admin → Users |

### Menjalankan Test

```bash
npx vitest run
npx vitest run --coverage --coverage.reporter=text
```

Pengecekan sebelum push (sama dengan CI):

```bash
npm run lint
npm run format:check
npx vitest run
npm run build
```

---
## Continuous Integration Status

CareConnect telah menerapkan **Continuous Integration (CI)** menggunakan GitHub Actions. Setiap perubahan kode yang di-push ke branch `main` atau `dev` akan secara otomatis menjalankan proses validasi project, meliputi:

- Install dependencies
- Generate Prisma Client
- Linting
- Prettier format checking
- Unit testing
- Build checking

Status CI saat ini: **Success**
