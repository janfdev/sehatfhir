# SehatFHIR

[![CI](https://github.com/janfdev/sehatfhir/actions/workflows/ci.yml/badge.svg)](https://github.com/janfdev/sehatfhir/actions/workflows/ci.yml)

Mini-EMR klinik berbasis **HL7 FHIR R4** + AI Clinical Scribe. Proyek
portofolio (demo, semua data fiktif) yang menggabungkan sistem rekam medis
dan asisten AI dokumentasi klinis.

Status: scaffold lokal Milestone 1. Arsitektur dikunci sebagai spek AEL
([Agentic Engineering Language](https://ael.sh/)) di
[`.ael/system.k`](.ael/system.k) — batas komponen dan invariant klinisnya
diperiksa mesin dengan `ael check`, bukan sekadar dokumen.

Dokumen proyek: [AGENTS.md](AGENTS.md) · [PRD.md](PRD.md) ·
[TRD.md](TRD.md) · [DESIGN.md](DESIGN.md)

## Struktur

```
apps/api/          Bun + Hono: FHIR API, RBAC, audit, scribe review
apps/web/          React + Vite SPA: dashboard + EMR forms
packages/fhir/     Tipe resource FHIR R4 + validator (murni, tanpa I/O)
packages/scribe/   Kontrak draf SOAP AI (provider belum diintegrasikan)
db/                Skema Drizzle/PostgreSQL + repository
.ael/              Spek arsitektur AEL (batas komponen + invariant)
```

## Jalan lokal

```bash
bun install
bun run test       # Vitest: validator, repository, FHIR service
bun run typecheck
bun run dev:api    # Hono API di http://localhost:3001
bun run dev:web    # Vite SPA di http://localhost:5173 (proxy /api ke API)
```

Scaffold saat ini memakai repository in-memory (data hilang saat restart);
adapter PostgreSQL/Drizzle memakai kontrak yang sama dan skemanya sudah ada
di `db/src/schema.ts`.

## API (Milestone 1)

Semua endpoint mengembalikan JSON FHIR murni
(`Content-Type: application/fhir+json`); error berbentuk `OperationOutcome`.

```bash
curl -X POST localhost:3001/api/fhir/Patient \
  -H 'content-type: application/fhir+json' \
  -d '{"resourceType":"Patient","name":[{"family":"Saputra","given":["Budi"]}],"gender":"male","birthDate":"1990-05-17"}'

curl 'localhost:3001/api/fhir/Patient?name=budi'
curl localhost:3001/api/fhir/Patient/patient-1
```

## Deploy (Coolify)

Dua resource dari repo ini, build pack Dockerfile, base directory `/`:

- BE `sehatfhir-api`: Dockerfile `/apps/api/Dockerfile`, port container **3001** (host mapping **3020:3001**),
  domain `api-sehatfhir.abyte.my.id`, healthcheck `GET /health`
- FE `sehatfhir-web`: Dockerfile `/apps/web/Dockerfile`, port **8080**,
  domain `sehatfhir.abyte.my.id`, build arg
  `VITE_API_URL=https://api-sehatfhir.abyte.my.id`

## Belum termasuk

RBAC + sesi login, Observation/Condition/MedicationRequest, Bundle transaksi,
dashboard klinik, dan integrasi provider STT/LLM untuk AI Scribe adalah
milestone berikutnya.
