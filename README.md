<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="apps/web/public/logo-dark.svg" />
    <img src="apps/web/public/logo.svg" alt="SehatFHIR" width="320" />
  </picture>
</p>

<h1 align="center">SehatFHIR</h1>

<p align="center">
  Sistem penunjang rumah sakit dan klinik berbasis <b>HL7 FHIR R4</b> dengan
  <b>AI Clinical Scribe</b> — antrean poli dan pengambilan obat, pendaftaran,
  ruang periksa, resep dan farmasi, jadwal poli, stok obat, layar panggilan,
  laporan operasional, dan rekam medis yang tersimpan sebagai resource FHIR
  tervalidasi.
</p>

<p align="center">
  <a href="https://sehatfhir.abyte.my.id">Website</a> ·
  <a href="https://sehatfhir.abyte.my.id/dashboard">Dashboard</a> ·
  <a href="https://api-sehatfhir.abyte.my.id/docs">Dokumentasi API (Scalar)</a>
</p>

![Landing SehatFHIR](docs/ui-landing.png)

![Dashboard SehatFHIR](docs/ui-dashboard.png)

## Tentang proyek

SehatFHIR adalah modul penunjang bertahap di samping sistem rumah sakit yang
sudah ada, bukan penggantinya. Satu hari kerja klinik mengalir dalam satu
riwayat: pasien mendaftar dan mendapat nomor antrean, dipanggil ke ruang
periksa, dokter memeriksa sambil AI menyusun draf catatan SOAP dari percakapan
tatap muka, dokter menyetujui drafnya, lalu observasi, diagnosis ICD-10,
resep, dan catatan tersimpan rapi sebagai resource FHIR R4. Farmasi melihat
antrean pengambilan obat, pemilik klinik melihat laporan dan aktivitas
kunjungan.

Dibuat oleh [Rizqi Noor Fauzan](https://github.com/janfdev) sebagai proyek
portofolio. Semua data bersifat fiktif.

## Fitur

- **Dashboard summary** — statistik hari klinik, grafik kunjungan per jam,
  aktivitas 7/30 hari, diagnosis terbanyak, stok hampir habis
- **Antrean kanban** — Menunggu, Dipanggil, Diperiksa, Selesai; seret kartu
  atau tombol Panggil / Masuk ruang / Selesaikan, tersimpan ke server
- **Pendaftaran pasien** — nomor antrean dan kartu berobat otomatis
- **Ruang periksa + AI Clinical Scribe** — transkrip konsultasi, draf SOAP,
  persetujuan dokter sebelum tersimpan (transkrip saat ini simulasi;
  transkripsi asli dengan diarization pembicara direncanakan)
- **Resep dan farmasi** — antrean pengambilan obat per status
- **Jadwal poli, stok obat, layar panggilan** nomor antrean
- **Laporan** — filter tanggal, export CSV per bulan, chart aktivitas
- **Dokter dan pengguna** — CRUD admin dengan data table, peran
  admin/dokter/perawat/apoteker ditegakkan di server
- **FHIR R4** — Patient, Encounter, Observation, Condition,
  MedicationRequest, Composition; Bundle transaction dan
  `Patient/$everything`; error `OperationOutcome`
- **Waiting list demo gratis** dari landing page

## Teknologi

| Bagian | Teknologi |
| --- | --- |
| API | Bun, Hono, Zod |
| Web | React, Vite, Tailwind CSS, shadcn/ui, Hairline UI, Iconoir |
| Database | PostgreSQL 17, Drizzle ORM |
| Standar | HL7 FHIR R4, ICD-10, LOINC |
| Arsitektur | AEL (Agentic Engineering Language), diperiksa `ael check` |
| Deploy | Docker, Coolify, auto deploy dari GitHub |

## Struktur

```
apps/api/          Bun + Hono: FHIR API, auth, RBAC, laporan, seed
apps/web/          React + Vite: landing + dashboard
packages/fhir/     Tipe resource FHIR R4 + validator (murni, tanpa I/O)
packages/scribe/   Kontrak draf SOAP AI
db/                Skema Drizzle/PostgreSQL + repository
.ael/              Spek arsitektur AEL (batas komponen + invariant)
docs/              Gambar UI untuk README
```

Arsitektur dikunci sebagai spek AEL di [`.ael/system.k`](.ael/system.k):
`fhir_core` murni tanpa I/O, `scribe` tidak boleh menyentuh data layer dan
hanya membuat draf, dokter selalu menyetujui sebelum catatan tersimpan, web
hanya bicara ke API lewat HTTP. Setiap perubahan fitur memperbarui spek AEL di
commit yang sama lalu menjalankan `ael check --depth`.

Dokumen proyek: [AGENTS.md](AGENTS.md) · [PRD.md](PRD.md) ·
[TRD.md](TRD.md) · [DESIGN.md](DESIGN.md)

## Jalan lokal

```bash
bun install
bun run test        # 20 test: validator, repository, FHIR service
bun run typecheck
bun run dev:api     # API di http://localhost:3001
bun run dev:web     # Web di http://localhost:5173 (proxy /api ke API)
```

Tanpa `DATABASE_URL`, API memakai repository in-memory dengan data contoh.
Dengan `DATABASE_URL` PostgreSQL, data persisten dan seed terhubung tersedia
lewat `POST /api/admin/seed` (admin).

Akun contoh lokal: `admin@sehatfhir.id / admin123`,
`ayu@sehatfhir.id / dokter123`, `sari@sehatfhir.id / perawat123`,
`bimo@sehatfhir.id / apotek123`.

## API

Endpoint FHIR mengembalikan JSON FHIR murni
(`application/fhir+json`); semua `/api/*` wajib token sesi kecuali login dan
waiting list publik.

```bash
curl -X POST localhost:3001/api/auth/login \
  -H 'content-type: application/json' \
  -d '{"email":"admin@sehatfhir.id","password":"admin123"}'
```

## Lisensi

Proyek portofolio. Komponen UI Hairline dan shadcn/ui berlisensi MIT.
