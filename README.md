# SehatFHIR

[![CI](https://github.com/janfdev/sehatfhir/actions/workflows/ci.yml/badge.svg)](https://github.com/janfdev/sehatfhir/actions/workflows/ci.yml)

Mini-EMR klinik berbasis **HL7 FHIR R4** + AI Clinical Scribe. Proyek
portofolio (demo, semua data fiktif) yang menggabungkan sistem rekam medis
dan asisten AI dokumentasi klinis.

Status: scaffold lokal Milestone 1. Arsitektur dikunci sebagai spek AEL
([Agentic Engineering Language](https://ael.sh/)) di
[`.ael/system.k`](.ael/system.k) — batas komponen dan invariant klinisnya
diperiksa mesin dengan `ael check`, bukan sekadar dokumen.

## Struktur

```
apps/web/          Next.js: dashboard + FHIR API routes
packages/fhir/     Tipe resource FHIR R4 + validator (murni, tanpa I/O)
packages/scribe/   Kontrak draf SOAP AI (provider belum diintegrasikan)
db/                Skema Drizzle/PostgreSQL + repository
.ael/              Spek arsitektur AEL (batas komponen + invariant)
```

## Jalan lokal

```bash
npm install
npm test          # Vitest: validator, repository, FHIR service
npm run typecheck
npm run dev       # http://localhost:3000
```

Scaffold saat ini memakai repository in-memory (data hilang saat restart);
adapter PostgreSQL/Drizzle memakai kontrak yang sama dan skemanya sudah ada
di `db/src/schema.ts`.

## API (Milestone 1)

Semua endpoint mengembalikan JSON FHIR murni
(`Content-Type: application/fhir+json`); error berbentuk `OperationOutcome`.

```bash
curl -X POST localhost:3000/api/fhir/Patient \
  -H 'content-type: application/fhir+json' \
  -d '{"resourceType":"Patient","name":[{"family":"Saputra","given":["Budi"]}],"gender":"male","birthDate":"1990-05-17"}'

curl 'localhost:3000/api/fhir/Patient?name=budi'
curl localhost:3000/api/fhir/Patient/patient-1
```

## Belum termasuk

RBAC + sesi login, Observation/Condition/MedicationRequest, Bundle transaksi,
dashboard klinik, dan integrasi provider STT/LLM untuk AI Scribe adalah
milestone berikutnya.
