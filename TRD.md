# TRD — SehatFHIR

Technical Requirements Document. Dokumen terkait: [AGENTS.md](AGENTS.md),
[PRD.md](PRD.md), [DESIGN.md](DESIGN.md). Batas arsitektur yang
mengikat ada di spek AEL [`.ael/system.k`](.ael/system.k); dokumen ini
menjelaskannya dalam bahasa manusia.

## 1. Stack

| Lapisan | Teknologi |
| --- | --- |
| Runtime & package manager | Bun >= 1.2 (workspaces) |
| API server | Hono (`apps/api`, port 3001) |
| Web | React 19 + Vite 7 SPA (`apps/web`, port 5173), Tailwind CSS 4, shadcn/Hairline UI |
| Domain FHIR | TypeScript murni (`packages/fhir`) |
| Scribe | TypeScript (`packages/scribe`), provider STT/LLM belum dipilih |
| Database | PostgreSQL + Drizzle ORM (`db/`); runtime saat ini in-memory |
| Test | Vitest |
| CI | GitHub Actions: typecheck, test, build, `ael check` |
| Arsitektur | AEL (ael.sh) — spek `.ael/` + `ael check --depth` |

Keputusan stack Bun + Hono + React + Vite menggantikan Next.js fullstack
agar batas API/UI tegas: RBAC, audit, dan review scribe hidup di satu
backend yang bisa diaudit, SPA tetap klien tipis.

## 2. Struktur repo

```
apps/api/          Bun + Hono: FHIR API, RBAC, audit, scribe review
apps/web/          React + Vite SPA: landing, dashboard, form EMR
packages/fhir/     Tipe resource FHIR R4 + validator (murni, tanpa I/O)
packages/scribe/   Kontrak draf SOAP AI
db/                Skema Drizzle/PostgreSQL + repository
.ael/              Spek arsitektur AEL (batas komponen + invariant)
```

## 3. Komponen dan batasnya

- **`fhir_core`** (`packages/fhir`) — tipe dan validator resource.
  Dilarang bergantung ke web, API, scribe, data layer, provider AI.
- **`data_layer`** (`db/`) — repository + audit log. Dilarang bergantung
  ke kode HTTP/UI dan ke scribe.
- **`scribe`** (`packages/scribe`) — satu-satunya yang boleh bicara ke
  provider AI eksternal. Dilarang menyentuh data layer: keluarannya hanya
  draf SOAP.
- **`api_server`** (`apps/api`) — mengimplementasikan FHIR HTTP API,
  memakai fhir_core, data_layer, scribe. Dilarang memanggil provider AI
  langsung dan dilarang bergantung ke frontend.
- **`web_app`** (`apps/web`) — SPA; hanya bicara ke API lewat HTTP.
  Dilarang mengimpor data layer, scribe, atau provider AI.
- **`external_ai_provider`** — STT/LLM eksternal, belum dipilih.

Pelanggaran batas membuat `ael check` gagal (`arch/forbidden-dep`).

## 4. API

Semua endpoint di bawah `/api/fhir`, respons JSON FHIR murni dengan
`Content-Type: application/fhir+json`, tanpa envelope. Error berbentuk
`OperationOutcome`.

| Method | Endpoint | Status |
| --- | --- | --- |
| POST | `/api/fhir/Patient` | Ada (201) |
| GET | `/api/fhir/Patient?name=&identifier=` | Ada (Bundle searchset) |
| GET | `/api/fhir/Patient/:id` | Ada |
| POST | `/api/fhir/Encounter` | Ada (201) |
| POST/GET | Observation, Condition, MedicationRequest | Rencana |
| POST | `/api/fhir/Bundle` (transaksi all-or-nothing) | Rencana |
| POST | Scribe: transkripsi + draf SOAP + review | Rencana |

Aturan API:

- Resource divalidasi `packages/fhir` sebelum disimpan; invalid → 422
  `OperationOutcome`.
- Setiap create/read/search menulis audit log.
- CORS aktif untuk `/api/*` selama demo; diperketat saat deploy.
- Maksimal satu diagnosis utama ICD-10 per Encounter.

## 5. Data

- Model: resource FHIR R4 disimpan sebagai JSONB di PostgreSQL dengan
  kolom indeks (pasien, encounter, kode) — skema Drizzle di
  `db/src/schema.ts`.
- Kontrak repository sama untuk in-memory (sekarang) dan PostgreSQL
  (berikutnya), sehingga pergantian adapter tidak mengubah API.
- Audit log append-only: aktor, aksi, resource, waktu.
- Hanya data dummy/fiktif. Audio konsultasi tidak pernah disimpan.

## 6. Keamanan

- RBAC dokter/perawat/admin + sesi login: **belum dibangun**; aktor audit
  saat ini placeholder `local-dev`. Invariant AEL-nya masih warning
  menunggu verifier.
- Review manusia sebelum SOAP tersimpan dan audio tidak disimpan:
  invariant terdeklarasi, verifier menyusul bersama fitur scribe.
- Rahasia hanya lewat environment/secret store, tidak pernah di repo.
- Provider AI diisolasi di `packages/scribe` agar prompt dan penanganan
  audio berada di satu tempat yang bisa diaudit.

## 7. Kualitas dan verifikasi

```bash
bun install
bun run test        # Vitest
bun run typecheck   # semua workspace
bun run build       # Vite build
bun run ael:check   # ael check --depth
```

- CI GitHub Actions menjalankan typecheck, test, build, dan
  `ael check --yes --depth` terhadap base commit, plus ringkasan
  `ael diff` di Step Summary. `--strict` belum dipakai karena tiga
  invariant masih menunggu verifier.
- `CODEOWNERS` melindungi `/.ael/` dan `/.github/`.
- Target saat ini: test hijau, typecheck bersih, `ael check` 0 error,
  coverage simbol publik 100%.

## 8. Deploy (Coolify)

Diputuskan 1 Jan 2027: BE dan FE dideploy sebagai dua resource Coolify
dari repo yang sama (build pack Dockerfile, base directory `/`).

| Resource | Dockerfile | Port container | Domain |
| --- | --- | --- | --- |
| BE `sehatfhir-api` | `/apps/api/Dockerfile` | 3001 (host 3020) | `api-sehatfhir.abyte.my.id` |
| FE `sehatfhir-web` | `/apps/web/Dockerfile` | 8080 | `sehatfhir.abyte.my.id` |

- BE: image `oven/bun:1.4-alpine`, user non-root `bun`, healthcheck
  `GET /health`, env `PORT=3001`. Repository masih in-memory: data demo
  hilang saat container restart, sesuai status Milestone 1.
- FE: build Vite (build arg `VITE_API_URL=https://api-sehatfhir.abyte.my.id`)
  lalu disajikan nginx unprivileged dengan fallback SPA.
- Domain `*.abyte.my.id` dimapping lewat Dahono ke port container di
  atas; HTTPS dari proxy Coolify/Dahono.
- Label demo/data dummy tetap terlihat; database persisten menyusul
  bersama adapter PostgreSQL.
