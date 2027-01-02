// OpenAPI 3.1 description rendered by Scalar at /docs.
const ok = (description: string) => ({ "200": { description } });
const created = (description: string) => ({ "201": { description } });
const auth = [{ bearerAuth: [] }];

export const openApiSpec = {
  openapi: "3.1.0",
  info: {
    title: "SehatFHIR API",
    version: "1.0.0",
    description:
      "Sistem penunjang rumah sakit dan klinik berbasis HL7 FHIR R4. Semua /api wajib token sesi kecuali login dan waiting list publik. Masuk lewat POST /api/auth/login, lalu pakai token sebagai Bearer.",
  },
  servers: [{ url: "https://api-sehatfhir.abyte.my.id", description: "Produksi" }],
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "HMAC token" },
    },
  },
  paths: {
    "/health": { get: { tags: ["Sistem"], summary: "Status API dan mode penyimpanan", responses: ok("API sehat") } },
    "/api/auth/login": {
      post: {
        tags: ["Auth"], summary: "Masuk dan dapatkan token sesi",
        requestBody: { required: true, content: { "application/json": { schema: { type: "object", required: ["email", "password"], properties: { email: { type: "string", example: "admin@sehatfhir.id" }, password: { type: "string", example: "admin123" } } } } } },
        responses: ok("Token dan pengguna"),
      },
    },
    "/api/auth/me": { get: { tags: ["Auth"], summary: "Pengguna yang sedang masuk", security: auth, responses: ok("Profil sesi") } },
    "/api/register": {
      post: {
        tags: ["Pendaftaran"], summary: "Registrasi pasien baru + nomor antrean", security: auth,
        requestBody: { required: true, content: { "application/json": { schema: { type: "object", required: ["name", "gender", "birthDate", "complaint"], properties: { name: { type: "string" }, gender: { type: "string", enum: ["male", "female"] }, birthDate: { type: "string", format: "date" }, complaint: { type: "string" } } } } } },
        responses: created("Pasien, kunjungan, nomor antrean"),
      },
    },
    "/api/queue/{encounterId}": {
      patch: {
        tags: ["Antrean"], summary: "Ubah status antrean (panggil, periksa, selesai)", security: auth,
        parameters: [{ name: "encounterId", in: "path", required: true, schema: { type: "string" } }],
        requestBody: { required: true, content: { "application/json": { schema: { type: "object", properties: { status: { type: "string", enum: ["planned", "arrived", "in-progress", "finished"] } } } } } },
        responses: ok("Status diperbarui"),
      },
    },
    "/api/queue/call-screen": { get: { tags: ["Antrean"], summary: "Antrean untuk layar panggilan", security: auth, responses: ok("Daftar panggilan") } },
    "/api/fhir/Patient": {
      get: { tags: ["FHIR"], summary: "Cari pasien (Bundle searchset)", security: auth, parameters: [{ name: "name", in: "query", schema: { type: "string" } }], responses: ok("Bundle Patient") },
      post: { tags: ["FHIR"], summary: "Buat Patient FHIR R4", security: auth, responses: created("Patient tersimpan") },
    },
    "/api/fhir/Patient/{id}": {
      get: { tags: ["FHIR"], summary: "Ambil satu Patient", security: auth, parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: ok("Patient") },
    },
    "/api/fhir/Patient/{id}/$everything": {
      get: { tags: ["FHIR"], summary: "Semua resource milik pasien", security: auth, parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: ok("Bundle lengkap pasien") },
    },
    "/api/fhir/Encounter": {
      get: { tags: ["FHIR"], summary: "Daftar kunjungan/antrean", security: auth, responses: ok("Bundle Encounter") },
      post: { tags: ["FHIR"], summary: "Buat Encounter", security: auth, responses: created("Encounter tersimpan") },
    },
    "/api/fhir/Observation": { post: { tags: ["FHIR"], summary: "Simpan Observation (mis. suhu, LOINC)", security: auth, responses: created("Observation tersimpan") } },
    "/api/fhir/Condition": { post: { tags: ["FHIR"], summary: "Simpan Condition (diagnosis ICD-10)", security: auth, responses: created("Condition tersimpan") } },
    "/api/fhir/MedicationRequest": { post: { tags: ["FHIR"], summary: "Simpan resep MedicationRequest", security: auth, responses: created("Resep tersimpan") } },
    "/api/fhir/Composition": { post: { tags: ["FHIR"], summary: "Simpan catatan SOAP Composition", security: auth, responses: created("Catatan tersimpan") } },
    "/api/fhir/Bundle": { post: { tags: ["FHIR"], summary: "Bundle transaction", security: auth, responses: created("Transaction response") } },
    "/api/pharmacy": { get: { tags: ["Farmasi"], summary: "Antrean pengambilan obat", security: auth, responses: ok("Daftar resep") } },
    "/api/pharmacy/{id}": {
      patch: { tags: ["Farmasi"], summary: "Ubah status resep", security: auth, parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: ok("Status resep diperbarui") },
    },
    "/api/poli": { get: { tags: ["Operasional"], summary: "Jadwal poli", security: auth, responses: ok("Daftar poli") } },
    "/api/stock": { get: { tags: ["Operasional"], summary: "Stok obat (admin/apoteker)", security: auth, responses: ok("Daftar stok") } },
    "/api/patients/{id}/history": {
      get: { tags: ["Pasien"], summary: "Riwayat pasien", security: auth, parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: ok("Riwayat lengkap") },
      patch: { tags: ["Pasien"], summary: "Ubah nama pasien (admin)", security: auth, parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: ok("Diperbarui") },
      delete: { tags: ["Pasien"], summary: "Nonaktifkan pasien (admin)", security: auth, parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: ok("Dinonaktifkan") },
    },
    "/api/reports/summary": { get: { tags: ["Laporan"], summary: "Ringkasan kunjungan dan diagnosis", security: auth, responses: ok("Ringkasan laporan") } },
    "/api/reports/activity": {
      get: { tags: ["Laporan"], summary: "Aktivitas kunjungan 7/30 hari", security: auth, parameters: [{ name: "days", in: "query", schema: { type: "integer", enum: [7, 30] } }], responses: ok("Seri aktivitas") },
    },
    "/api/reports/export": {
      get: { tags: ["Laporan"], summary: "Export CSV filter tanggal", security: auth, parameters: [{ name: "from", in: "query", schema: { type: "string", format: "date" } }, { name: "to", in: "query", schema: { type: "string", format: "date" } }], responses: ok("File CSV") },
    },
    "/api/users": {
      get: { tags: ["Pengguna"], summary: "Daftar dokter dan pengguna (admin)", security: auth, responses: ok("Daftar pengguna") },
      post: { tags: ["Pengguna"], summary: "Tambah pengguna (admin)", security: auth, responses: created("Pengguna dibuat") },
    },
    "/api/users/{id}": {
      patch: { tags: ["Pengguna"], summary: "Ubah pengguna (admin)", security: auth, parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: ok("Diperbarui") },
      delete: { tags: ["Pengguna"], summary: "Hapus pengguna (admin)", security: auth, parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: ok("Dihapus") },
    },
    "/api/waitlist": {
      post: { tags: ["Waiting list"], summary: "Daftar demo gratis (publik)", responses: created("Terdaftar di waiting list") },
      get: { tags: ["Waiting list"], summary: "Daftar waiting list (admin)", security: auth, responses: ok("Daftar pendaftar") },
    },
    "/api/admin/seed": { post: { tags: ["Admin"], summary: "Seed data terhubung semua menu (admin)", security: auth, responses: ok("Seed selesai") } },
  },
};
