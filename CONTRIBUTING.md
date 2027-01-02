# Berkontribusi ke SehatFHIR

Terima kasih sudah tertarik. SehatFHIR adalah sistem penunjang rumah sakit
dan klinik open source berbasis FHIR R4.

## Menjalankan lokal

```bash
docker compose up --build
# web http://localhost:8080, api http://localhost:3001/docs
```

Atau manual dengan Bun:

```bash
bun install
bun run dev:api
bun run dev:web
```

## Customize

Semua konfigurasi lewat `.env` (lihat `.env.example`): `DATABASE_URL`,
`SESSION_SECRET`, `PORT`, `VITE_API_URL`, `CLINIC_NAME`, `DOCTOR_FEE`.

## Aturan

- Perubahan perilaku wajib test (TDD): test merah, implementasi, hijau.
- Jalankan `bun run test`, `bun run typecheck`, dan `ael check --depth`.
- Perbarui `.ael/system.k` di commit yang sama bila fitur berubah.
- Data contoh selalu fiktif. Jangan commit kredensial atau data pasien asli.
- UI Bahasa Indonesia, komponen shadcn/Hairline, ikon Iconoir.
