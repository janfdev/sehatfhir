# AGENTS.md — SehatFHIR

Panduan untuk AI coding agent (dan manusia) yang bekerja di repo ini.
Baca dokumen ini sebelum mengubah kode. Dokumen terkait:
[PRD.md](PRD.md) (produk), [TRD.md](TRD.md) (teknis), [DESIGN.md](DESIGN.md) (desain).

## Apa proyek ini

SehatFHIR adalah mini-EMR klinik berbasis **HL7 FHIR R4** + **AI Clinical
Scribe**. Ini proyek portofolio/demo: **semua data pasien fiktif**, bukan
sistem produksi, tanpa klaim kepatuhan regulasi, dan tanpa integrasi
SATUSEHAT nyata pada MVP.

## Stack

- **Runtime/package manager:** Bun (>= 1.2), workspaces
- **API:** Hono di `apps/api` (port 3001)
- **Web:** React + Vite SPA di `apps/web` (port 5173, proxy `/api` ke API),
  Tailwind CSS 4, komponen UI shadcn/Hairline UI
- **Domain:** `packages/fhir` (tipe + validator FHIR R4, murni tanpa I/O),
  `packages/scribe` (kontrak draf SOAP AI)
- **Data:** `db/` — skema Drizzle/PostgreSQL + repository. Adapter PostgreSQL+Drizzle aktif bila `DATABASE_URL` terisi; tanpa itu fallback in-memory. Validasi input API dengan Zod.
- **Arsitektur:** spek AEL di `.ael/system.k`, diperiksa dengan `ael check`

## Perintah

```bash
bun install
bun run test        # Vitest: validator, repository, FHIR service
bun run typecheck   # tsc --noEmit untuk semua workspace
bun run build       # build Vite apps/web
bun run dev:api     # Hono API http://localhost:3001
bun run dev:web     # Vite SPA http://localhost:5173
bun run ael:check   # ael check --depth (butuh binary ael)
```

## Batas arsitektur (tidak boleh dilanggar)

Batas ini dikunci di `.ael/system.k` dan diperiksa mesin. Jangan
mengakali `ael check`; kalau batasnya memang harus berubah, ubah speknya
secara sadar dan jalankan `ael lock`.

1. `packages/fhir` murni: tidak boleh mengimpor web, API, scribe, data
   layer, atau provider AI.
2. `packages/scribe` tidak boleh menyentuh data layer. AI hanya membuat
   **draf** SOAP; dokter meninjau dan menyetujui sebelum tersimpan sebagai
   FHIR `Composition`.
3. Hanya `packages/scribe` yang boleh bicara ke provider AI eksternal.
   `apps/api` dan `apps/web` dilarang memanggil provider AI langsung.
4. `apps/web` hanya bicara ke API lewat HTTP. Dilarang mengimpor data
   layer atau scribe dari browser.
5. `db/` tidak boleh bergantung ke kode HTTP/UI.
6. Resource FHIR R4 **divalidasi sebelum disimpan**.
7. Audio konsultasi **tidak disimpan** setelah transkripsi.
8. Setiap baca/tulis rekam medis wajib masuk **audit log**; akses dibatasi
   RBAC dokter/perawat/admin (RBAC belum dibangun — aktor audit saat ini
   placeholder `local-dev`, jangan mengklaim sebaliknya).
9. Respons endpoint FHIR adalah JSON FHIR murni
   (`application/fhir+json`), tanpa envelope; error berbentuk
   `OperationOutcome`.
10. Bundle transaksi bersifat all-or-nothing; maksimal satu diagnosis utama
    ICD-10 per Encounter.

## Aturan kerja

- **Kejujuran status:** bedakan yang sudah jalan dan yang masih rencana.
  Jangan mengklaim fitur selesai sebelum test/build/smoke test benar-benar
  dijalankan. Tiga invariant AEL masih warning karena verifier-nya belum
  ada: audio tidak disimpan, review manusia sebelum SOAP tersimpan, RBAC.
- **Data:** hanya data dummy/fiktif. Jangan memasukkan data pasien asli,
  kredensial, token, atau dokumen internal ke repo.
- **AEL selalu ter-update (1 Jan 2027):** setiap perubahan fitur wajib
  memperbarui `.ael/system.k` (requirement/decision/bind) di commit yang
  sama, lalu `ael check --depth`.
- **Test:** perubahan perilaku wajib disertai test. Jalankan
  `bun run test`, `bun run typecheck`, dan `ael check --depth` sebelum
  menyatakan selesai.
- **UI:** ikuti [DESIGN.md](DESIGN.md). Komponen Hairline/shadcn diinstall
  lewat CLI shadcn ke `apps/web`, bukan copy-paste manual tanpa atribusi
  lisensi.
- **Bahasa:** UI dan dokumentasi Bahasa Indonesia; istilah FHIR/klinis
  mengikuti standar (Patient, Encounter, Observation, dst).
- **Keputusan terbuka** (jangan diputuskan sepihak): provider STT/LLM
  scribe, target deploy demo, persetujuan data seed, konfirmasi semantik
  Bundle all-or-nothing.

## Status milestone

- **Milestone 1 (selesai):** scaffold Bun + Hono + React + Vite, endpoint
  Patient (create/search/read) dan Encounter (create), validator FHIR,
  audit log, spek AEL 39 entitas.
- **Dashboard v1 (1 Jan 2027):** `/dashboard` papan antrean hidup,
  ruang periksa voice scribe (animasi gelombang + transkrip + draf SOAP
  + persetujuan dokter + stempel), endpoint Observation/Condition/
  MedicationRequest/Composition, seed hari klinik fiktif in-memory.
  Transkrip masih simulasi terjadwal — provider STT/LLM belum dipilih.
- **Tahap fitur (1 Jan 2027):** PostgreSQL+Drizzle adapter, Zod, login+peran
  (admin/doctor/nurse/pharmacist, akun contoh di layar login), registrasi
  pasien, antrean tersimpan, antrean farmasi, riwayat pasien, waiting list
  persisten bila DATABASE_URL terisi.
- **Berikutnya:** aktifkan DATABASE_URL di Coolify, Bundle transaksi,
  integrasi provider AI untuk scribe.
