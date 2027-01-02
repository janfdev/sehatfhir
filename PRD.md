# PRD — SehatFHIR

Product Requirements Document. Dokumen terkait: [AGENTS.md](AGENTS.md),
[TRD.md](TRD.md), [DESIGN.md](DESIGN.md).

## 1. Ringkasan

SehatFHIR adalah mini-EMR (Electronic Medical Record) untuk klinik kecil
berbasis standar **HL7 FHIR R4**, dilengkapi **AI Clinical Scribe** yang
membantu dokter menyusun catatan SOAP dari konsultasi. Proyek ini adalah
demo portofolio: semua data fiktif, bukan untuk layanan klinis nyata.

Masalah yang diangkat: pencatatan klinis manual memakan waktu dokter, dan
data rekam medis di sistem kecil sering tidak terstandar sehingga sulit
dipertukarkan. SehatFHIR menunjukkan dua jawaban sekaligus: data klinis
yang sejak awal berbentuk resource FHIR R4 yang valid, dan draf catatan
SOAP dari AI yang tetap melewati persetujuan dokter.

## 2. Pengguna

| Peran | Kebutuhan utama |
| --- | --- |
| Dokter | Melihat pasien & kunjungan, mencatat diagnosis/resep, meninjau dan menyetujui draf SOAP dari AI |
| Perawat | Registrasi pasien, membuat kunjungan, mencatat observasi (tanda vital) |
| Admin klinik | Mengelola pengguna dan peran, melihat audit log |
| Penilai portofolio | Memverifikasi API FHIR murni, batas keamanan AI, dan kualitas rekayasa lewat repo publik |

## 3. Prinsip produk

1. **FHIR sejak lahir.** Setiap data klinis adalah resource FHIR R4 yang
   divalidasi sebelum disimpan; API mengembalikan JSON FHIR murni.
2. **AI hanya mendraf.** Scribe tidak pernah menulis rekam medis langsung.
   Dokter selalu meninjau, mengoreksi, dan menyetujui.
3. **Audio tidak disimpan.** Rekaman konsultasi dihapus setelah
   transkripsi.
4. **Semua akses teraudit.** Setiap baca/tulis rekam medis tercatat dengan
   aktornya; akses dibatasi peran.
5. **Jujur soal status.** Fitur yang belum dibangun tidak diklaim ada.

## 4. Lingkup MVP

### Sudah ada (Milestone 1)

- Registrasi pasien: `POST /api/fhir/Patient`
- Pencarian pasien: `GET /api/fhir/Patient?name=&identifier=` (Bundle
  `searchset`)
- Baca pasien: `GET /api/fhir/Patient/:id`
- Buat kunjungan: `POST /api/fhir/Encounter`
- Validasi resource sebelum simpan; error `OperationOutcome` (422)
- Audit log pada create/read/search (aktor masih placeholder `local-dev`)
- Landing page web (React + Vite) sebagai pintu masuk demo

### Milestone berikutnya

- Resource Observation (tanda vital), Condition (diagnosis ICD-10),
  MedicationRequest (resep)
- Bundle transaksi kunjungan lengkap (all-or-nothing)
- Login + RBAC dokter/perawat/admin; aktor audit dari sesi
- Dashboard klinik: daftar pasien, antrean kunjungan, detail encounter
- AI Scribe end-to-end: rekam → transkripsi → draf SOAP → review dokter →
  simpan sebagai `Composition`
- Adapter PostgreSQL (saat ini repository in-memory)
- Data seed pasien dummy Indonesia

### Di luar lingkup MVP

- Integrasi SATUSEHAT nyata dan klaim kepatuhan regulasi
- Data pasien asli dalam bentuk apa pun
- Telemedicine, billing/keuangan, farmasi/inventaris
- Aplikasi mobile native

## 5. Alur utama

1. **Registrasi:** perawat mendaftarkan pasien → tersimpan sebagai
   `Patient` tervalidasi.
2. **Kunjungan:** pasien datang → `Encounter` dibuat; tanda vital dicatat
   sebagai `Observation`.
3. **Pemeriksaan:** dokter mencatat diagnosis (`Condition`, satu diagnosis
   utama ICD-10) dan resep (`MedicationRequest`).
4. **Scribe:** konsultasi direkam → audio ditranskripsi lalu dihapus → AI
   menyusun draf SOAP → dokter meninjau/mengoreksi → disetujui menjadi
   `Composition`, atau dibuang.
5. **Audit:** setiap langkah di atas tercatat di audit log.

## 6. Kriteria keberhasilan demo

- Endpoint FHIR mengembalikan resource murni `application/fhir+json`
  tanpa envelope; input invalid ditolak `OperationOutcome`.
- Test suite hijau dan `ael check` 0 error di CI.
- Batas keamanan AI terbukti: scribe tidak punya jalur ke penyimpanan
  (diperiksa `ael check`, bukan sekadar janji di dokumen).
- Pengunjung repo bisa menjalankan demo lokal dengan `bun install` dan dua
  perintah dev.

## 7. Keputusan terbuka

1. Provider STT + LLM scribe: API berbayar atau gratis/lokal.
2. Target deploy demo (mis. VPS sendiri vs platform PaaS + database
   terkelola).
3. Persetujuan data seed pasien dummy.
4. Konfirmasi semantik Bundle all-or-nothing sebelum Milestone 2.

## 5. Status 2 Jan 2027 — sistem penunjang rumah sakit

Positioning naik kelas dari mini-EMR klinik menjadi sistem penunjang rumah
sakit dan klinik, open source, bisa di-customize lewat `.env` dan
`docker compose up`.

### Sudah dibangun

- Landing show client + waiting list demo gratis
- Dashboard 6 role: owner, admin, IT, dokter, perawat, apoteker/kasir
- Permission role bisa di-manage admin/IT (matriks, tabel role_permissions)
- Antrean kanban, pendaftaran, ruang periksa draf SOAP, resep/farmasi,
  jadwal poli, stok obat, layar panggilan
- Kasir: tagihan otomatis, generate QRIS, simulasi bayar, pendapatan owner,
  invoice persisten PostgreSQL
- Laporan filter tanggal, export CSV, chart aktivitas 7/30 hari shadcn
- CRUD pengguna/pasien/stok/poli, seed terhubung, Scalar API docs
- Skema operasional: invoices, invoice_items, payments, medicine_stock,
  poli_schedules, role_permissions
- TDD 29 test, AEL terverifikasi, docker-compose, LICENSE MIT, CONTRIBUTING

### Belum selesai (target 3 hari)

- Hari 1: audit better-layout, better-colors, unslop-dashboard, security;
  perbaiki temuan kritis UI dan keamanan
- Hari 2: create/edit sebagai halaman sendiri (bukan dialog saja), empty
  state, search/filter, label form, footer kepercayaan
- Hari 3: verifikasi semua role live, screenshot README, buka repo publik
- AI scribe asli (Whisper + diarization) ditunda atas pilihan owner
- SATUSEHAT nyata butuh kredensial resmi
