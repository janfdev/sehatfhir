import { auditEntry, lowStock } from "./ops";
import { buildInvoice, qrisPayload, revenueSummary, type Invoice } from "./billing";
import { Hono } from "hono";
import { Scalar } from "@scalar/hono-api-reference";
import { openApiSpec } from "./openapi";
import { cors } from "hono/cors";
import {
  createClinical,
  createEncounter,
  createPatient,
  getPatient,
  searchClinical,
  searchPatients,
} from "./fhir-service";
import { fhirJson } from "./respond";
import { addWaitlist, createUser, deleteUser, findUser, listUsers, listWaitlist, loadInvoices, loadPermissions, savePermissions, repo, saveInvoice, storageMode, updateUser } from "./store";
import { loginSchema, pharmacyPatchSchema, queuePatchSchema, registerSchema, hashPassword, signToken, verifyPassword, verifyToken, waitlistSchema, type SessionUser } from "./auth";

export const app = new Hono();

// CORS on every route: the web app health-checks /health cross-origin.
app.use("*", cors({ origin: ["https://sehatfhir.abyte.my.id", "http://localhost:5173"] }));

// Auth gate (security audit 2027-01-01): every /api route needs a session,
// except login and the public waitlist signup.
app.use("/api/*", async (c, next) => {
  const path = c.req.path;
  if (path === "/api/auth/login" || (path === "/api/waitlist" && c.req.method === "POST")) return next();
  const user = verifyToken((c.req.header("authorization") ?? "").replace("Bearer ", ""));
  if (!user) return c.json({ error: "Belum masuk." }, 401);
  const roleRules: Array<[RegExp, string[]]> = [
    [/^\/api\/waitlist$/, ["admin"]],
    [/^\/api\/users/, ["admin", "it"]],
    [/^\/api\/audit/, ["admin", "it", "owner"]],
    [/^\/api\/permissions/, ["admin", "it"]],
    [/^\/api\/admin/, ["admin"]],
    [/^\/api\/stock$/, ["admin", "pharmacist"]],
    [/^\/api\/pharmacy/, ["admin", "doctor", "pharmacist"]],
    [/^\/api\/reports/, ["admin", "doctor", "owner"]],
    [/^\/api\/billing/, ["admin", "pharmacist", "owner"]],
  ];
  for (const [re, roles] of roleRules) {
    if (re.test(path) && user.role !== "admin" && !roles.includes(user.role)) return c.json({ error: "Peran Anda tidak berhak mengakses ini." }, 403);
  }
  return next();
});

app.get("/openapi.json", (c) => c.json(openApiSpec));
app.get("/docs", Scalar({ url: "/openapi.json", theme: "kepler", pageTitle: "SehatFHIR API" }));
app.get("/health", (c) => c.json({ status: "ok", service: "sehatfhir-api", storage: storageMode }));
app.get("/health/db", async (c) => {
  try {
    const patients = await repo.search("Patient", {});
    return c.json({ storage: storageMode, patients: patients.length });
  } catch (e) {
    const cause = e instanceof Error ? (e as { cause?: Error }).cause : undefined;
    return c.json({ storage: storageMode, error: cause?.message ?? (e instanceof Error ? e.message : String(e)) }, 500);
  }
});

app.get("/", (c) => c.redirect("/docs"));

app.post("/api/fhir/Patient", async (c) => {
  const input: unknown = await c.req.json().catch(() => null);
  return fhirJson(await createPatient(repo, input));
});

app.get("/api/fhir/Patient", async (c) => {
  return fhirJson(
    await searchPatients(repo, {
      name: c.req.query("name"),
      identifier: c.req.query("identifier"),
    }),
  );
});

app.get("/api/fhir/Patient/:id", async (c) => {
  return fhirJson(await getPatient(repo, c.req.param("id")));
});

app.post("/api/fhir/Encounter", async (c) => {
  const input: unknown = await c.req.json().catch(() => null);
  return fhirJson(await createEncounter(repo, input));
});

for (const type of [
  "Encounter",
  "Observation",
  "Condition",
  "MedicationRequest",
  "Composition",
] as const) {
  if (type !== "Encounter") {
    app.post(`/api/fhir/${type}`, async (c) => {
      const input: unknown = await c.req.json().catch(() => null);
      return fhirJson(await createClinical(repo, input));
    });
  }
  app.get(`/api/fhir/${type}`, async (c) => {
    return fhirJson(await searchClinical(repo, type, c.req.query("patient")));
  });
}

app.post("/api/waitlist", async (c) => {
  const parsed = waitlistSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Nama, nama klinik, dan email yang valid wajib diisi." }, 422);
  const position = await addWaitlist({ ...parsed.data, email: parsed.data.email.toLowerCase() });
  return c.json({ status: "terdaftar", position }, 201);
});

function currentUser(c: { req: { header: (n: string) => string | undefined } }): SessionUser | null {
  return verifyToken(c.req.header("authorization")?.replace(/^Bearer /, ""));
}

const loginAttempts = new Map<string, { count: number; until: number }>();
app.post("/api/auth/login", async (c) => {
  const parsed = loginSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Email dan kata sandi wajib diisi." }, 422);
  const key = parsed.data.email.toLowerCase();
  const attempt = loginAttempts.get(key);
  if (attempt && attempt.until > Date.now() && attempt.count >= 5) return c.json({ error: "Terlalu banyak percobaan. Coba lagi nanti." }, 429);
  const user = await findUser(parsed.data.email.toLowerCase());
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    return c.json({ error: "Email atau kata sandi salah." }, 401);
  }
  const session = { id: user.id, email: user.email, name: user.name, role: user.role };
  return c.json({ token: signToken(session), user: session });
});

app.get("/api/auth/me", (c) => {
  const user = currentUser(c);
  return user ? c.json({ user }) : c.json({ error: "Belum masuk." }, 401);
});

app.get("/api/waitlist", async (c) => {
  const user = currentUser(c);
  if (!user || user.role !== "admin") return c.json({ error: "Khusus admin." }, 403);
  return c.json({ entries: await listWaitlist() });
});

app.post("/api/register", async (c) => {
  const parsed = registerSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Data pendaftaran belum lengkap atau tidak valid.", issues: parsed.error.issues.map((i) => i.path.join(".")) }, 422);
  const { name, gender, birthDate, complaint } = parsed.data;
  const parts = name.split(" ");
  const id = `pasien-${Date.now().toString(36)}`;
  const patients = await repo.search("Patient", {});
  const card = `KB-${1000 + patients.length}`;
  const patient = await repo.create({
    resourceType: "Patient", id, active: true,
    identifier: [{ system: "urn:sehatfhir:kartu-berobat", value: card }],
    name: [{ given: parts.slice(0, -1).length ? parts.slice(0, -1) : parts, family: parts.length > 1 ? parts.at(-1) : "" }],
    gender, birthDate,
  });
  const encounters = await repo.search("Encounter", {});
  const queueNumber = `A-${String(11 + encounters.length).padStart(3, "0")}`;
  const encounter = await repo.create({
    resourceType: "Encounter", id: `kunjungan-${id}`, status: "planned",
    class: { system: "http://terminology.hl7.org/CodeSystem/v3-ActCode", code: "AMB", display: "ambulatory" },
    subject: { reference: `Patient/${id}`, display: name },
    period: { start: new Date().toISOString() }, reasonCode: [{ text: complaint }], queueNumber,
  });
  return c.json({ patient, encounter, queueNumber }, 201);
});

app.patch("/api/queue/:encounterId", async (c) => {
  const parsed = queuePatchSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Status antrean tidak valid." }, 422);
  const encounter = await repo.getById("Encounter", c.req.param("encounterId"));
  if (!encounter || encounter.resourceType !== "Encounter") return c.json({ error: "Kunjungan tidak ditemukan." }, 404);
  const updated = await repo.update({ ...encounter, status: parsed.data.status });
  return c.json({ encounter: updated });
});

app.get("/api/pharmacy", async (c) => {
  const meds = await repo.search("MedicationRequest", {});
  return c.json({ entries: meds });
});

app.patch("/api/pharmacy/:id", async (c) => {
  const parsed = pharmacyPatchSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Status resep tidak valid." }, 422);
  const med = await repo.getById("MedicationRequest", c.req.param("id"));
  if (!med || med.resourceType !== "MedicationRequest") return c.json({ error: "Resep tidak ditemukan." }, 404);
  return c.json({ medication: await repo.update({ ...med, status: parsed.data.status }) });
});

app.get("/api/patients/:id/history", async (c) => {
  const id = c.req.param("id");
  const types = ["Encounter", "Observation", "Condition", "MedicationRequest", "Composition"] as const;
  const history: Record<string, unknown[]> = {};
  for (const type of types) history[type] = await repo.search(type, { patient: id });
  return c.json({ patient: await repo.getById("Patient", id), history });
});

const port = Number(process.env.PORT ?? 3001);

export default {
  port,
  fetch: app.fetch,
};

// --- staged features (2027-01-01): schedule, stock, reports, call screen, bundle
const POLI = [
  { id: "umum", name: "Poli Umum", doctor: "dr. Ayu Lestari", hours: "08.00–12.00", room: "Ruang 1" },
  { id: "anak", name: "Poli Anak", doctor: "dr. Bimo Prasetyo", hours: "08.00–11.00", room: "Ruang 2" },
  { id: "gigi", name: "Poli Gigi", doctor: "drg. Sinta Maharani", hours: "09.00–13.00", room: "Ruang 3" },
  { id: "kandungan", name: "Poli Kandungan", doctor: "dr. Ratna Wijaya", hours: "10.00–14.00", room: "Ruang 4" },
];
const STOCK = [
  { id: "parasetamol", name: "Parasetamol 500 mg", unit: "tablet", stock: 420, min: 100 },
  { id: "amoksisilin", name: "Amoksisilin 500 mg", unit: "kapsul", stock: 86, min: 100 },
  { id: "antasida", name: "Antasida DOEN", unit: "tablet", stock: 210, min: 80 },
  { id: "cetirizine", name: "Cetirizine 10 mg", unit: "tablet", stock: 64, min: 60 },
  { id: "omeprazol", name: "Omeprazol 20 mg", unit: "kapsul", stock: 38, min: 60 },
  { id: "vitamin-c", name: "Vitamin C 500 mg", unit: "tablet", stock: 530, min: 100 },
];
app.get("/api/poli", (c) => c.json({ poli: POLI }));
app.get("/api/stock", (c) => c.json({ stock: STOCK }));
app.get("/api/reports/summary", async (c) => {
  const encounters = (await searchClinical(repo, "Encounter")).body as { entry?: unknown[] };
  const conditions = (await searchClinical(repo, "Condition")).body as { entry?: unknown[] };
  const entries = (encounters.entry ?? []) as Array<{ resource: { status?: string } }>;
  const byStatus: Record<string, number> = {};
  for (const e of entries) byStatus[e.resource.status ?? "?"] = (byStatus[e.resource.status ?? "?"] ?? 0) + 1;
  const dx: Record<string, number> = {};
  for (const e of ((conditions.entry ?? []) as Array<{ resource: { code?: { text?: string } } }>)) {
    const t = e.resource.code?.text ?? "Lainnya"; dx[t] = (dx[t] ?? 0) + 1;
  }
  return c.json({ totalVisits: entries.length, byStatus, topDiagnoses: Object.entries(dx).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, count]) => ({ name, count })) });
});
app.get("/api/queue/call-screen", async (c) => {
  const encounters = (await searchClinical(repo, "Encounter")).body as { entry?: unknown[] };
  const entries = ((encounters.entry ?? []) as Array<{ resource: { status?: string; queueNumber?: string; subject?: { display?: string } } }>)
    .filter((e) => e.resource.status === "arrived" || e.resource.status === "in-progress")
    .map((e) => ({ queue: e.resource.queueNumber, patient: e.resource.subject?.display, status: e.resource.status }));
  return c.json({ nowCalling: entries });
});
app.get("/api/fhir/Patient/:id/$everything", async (c) => {
  const id = c.req.param("id");
  const patientRes = await getPatient(repo, id); const patient = patientRes.status === 200 ? patientRes.body : null;
  if (!patient) return c.json(patientRes.body, 404);
  const types = ["Encounter", "Observation", "Condition", "MedicationRequest", "Composition"] as const;
  const entry: unknown[] = [{ resource: patient }];
  for (const t of types) {
    const bundle = (await searchClinical(repo, t, id)).body as { entry?: unknown[] };
    for (const e of (bundle.entry ?? []) as Array<{ resource: unknown }>) entry.push({ resource: e.resource });
  }
  return c.json({ resourceType: "Bundle", type: "searchset", total: entry.length, entry }, 200, { "content-type": "application/fhir+json" });
});
app.post("/api/fhir/Bundle", async (c) => {
  const body = await c.req.json().catch(() => null);
  if (!body || body.resourceType !== "Bundle" || !Array.isArray(body.entry)) {
    return c.json({ resourceType: "OperationOutcome", issue: [{ severity: "error", code: "invalid", diagnostics: "Bundle with entry[] required" }] }, 422);
  }
  const saved: unknown[] = [];
  for (const e of body.entry as Array<{ resource?: { resourceType?: string } }>) {
    const r = e.resource;
    if (!r?.resourceType) return c.json({ resourceType: "OperationOutcome", issue: [{ severity: "error", code: "invalid", diagnostics: "entry.resource required" }] }, 422);
    const result = r.resourceType === "Patient" ? await createPatient(repo, r)
      : r.resourceType === "Encounter" ? await createEncounter(repo, r)
      : await createClinical(repo, r);
    if (result.status >= 400) return c.json(result.body, result.status as never);
    saved.push({ resource: result.body });
  }
  return c.json({ resourceType: "Bundle", type: "transaction-response", entry: saved }, 201, { "content-type": "application/fhir+json" });
});

// Reports: filter by date range + monthly CSV export; activity 7/30 days.
function encounterDate(e: { period?: { start?: string } }): string {
  return (e.period?.start ?? new Date().toISOString()).slice(0, 10);
}
app.get("/api/reports/activity", async (c) => {
  const days = c.req.query("days") === "30" ? 30 : 7;
  const encounters = (await searchClinical(repo, "Encounter")).body as { entry?: Array<{ resource: { period?: { start?: string } } }> };
  const counts: Record<string, number> = {};
  for (const e of encounters.entry ?? []) counts[encounterDate(e.resource)] = (counts[encounterDate(e.resource)] ?? 0) + 1;
  const series = Array.from({ length: days }, (_, i) => {
    const d = new Date(Date.now() - (days - 1 - i) * 86400000).toISOString().slice(0, 10);
    return { date: d, visits: counts[d] ?? 0 };
  });
  return c.json({ days, series });
});
app.get("/api/reports/export", async (c) => {
  const from = c.req.query("from") ?? "";
  const to = c.req.query("to") ?? "9999-12-31";
  const encounters = (await searchClinical(repo, "Encounter")).body as { entry?: Array<{ resource: { queueNumber?: string; status?: string; subject?: { display?: string }; reasonCode?: Array<{ text?: string }>; period?: { start?: string } } }> };
  const rows = (encounters.entry ?? []).map((e) => e.resource).filter((e) => encounterDate(e) >= from && encounterDate(e) <= to);
  const csv = ["tanggal,antrean,pasien,keluhan,status", ...rows.map((e) => [encounterDate(e), e.queueNumber ?? "", `"${(e.subject?.display ?? "").replaceAll('"', '""')}"`, `"${(e.reasonCode?.[0]?.text ?? "").replaceAll('"', '""')}"`, e.status ?? ""].join(","))].join("\n");
  return new Response(csv, { headers: { "content-type": "text/csv", "content-disposition": `attachment; filename="laporan-sehatfhir-${from || "semua"}-${to}.csv"` } });
});

// Doctor/user CRUD (admin only via role rule below).
app.get("/api/users", async (c) => c.json({ users: await listUsers() }));
app.post("/api/users", async (c) => {
  const body = await c.req.json().catch(() => null) as { name?: string; email?: string; role?: string; password?: string } | null;
  if (!body?.name || !body.email || !body.password || !["admin", "doctor", "nurse", "pharmacist"].includes(body.role ?? "")) {
    return c.json({ error: "Nama, email, peran, dan kata sandi wajib diisi." }, 422);
  }
  if (await findUser(body.email.toLowerCase())) return c.json({ error: "Email sudah terdaftar." }, 409);
  const user = { id: `user-${Date.now().toString(36)}`, email: body.email.toLowerCase(), name: body.name, role: body.role as never, passwordHash: hashPassword(body.password) };
  await createUser(user);
  const { passwordHash: _p, ...safe } = user;
  return c.json({ user: safe }, 201);
});
app.patch("/api/users/:id", async (c) => {
  const body = await c.req.json().catch(() => ({})) as { name?: string; email?: string; role?: string; password?: string };
  const patch: Record<string, string> = {};
  if (body.name) patch.name = body.name;
  if (body.email) patch.email = body.email.toLowerCase();
  if (body.role && ["admin", "doctor", "nurse", "pharmacist"].includes(body.role)) patch.role = body.role;
  if (body.password) patch.passwordHash = hashPassword(body.password);
  await updateUser(c.req.param("id"), patch as never);
  return c.json({ status: "diperbarui" });
});
app.delete("/api/users/:id", async (c) => {
  await deleteUser(c.req.param("id"));
  return c.json({ status: "dihapus" });
});

// Rich connected seed (admin): patients across 30 days with observations,
// conditions, prescriptions (pharmacy queue), and SOAP compositions.
app.post("/api/admin/seed", async (c) => {
  const names: Array<[string, string, string, string, string, string, string]> = [
    ["fauzan", "Fauzan", "Ramadhan", "male", "1998-04-12", "Demam dan menggigil", "R50.9"],
    ["lestari", "Lestari", "Ningrum", "female", "1992-08-25", "Kontrol tekanan darah", "I10"],
    ["joko", "Joko", "Susilo", "male", "1980-01-19", "Nyeri punggung bawah", "M54.5"],
    ["dewi", "Dewi", "Anggraini", "female", "2000-11-02", "Batuk berdahak", "J06.9"],
    ["rudi", "Rudi", "Hartono", "male", "1975-06-30", "Kontrol gula darah", "E11.9"],
    ["sariwati", "Sari", "Wulandari", "female", "1995-02-14", "Sakit gigi geraham", "K08.8"],
    ["bambang", "Bambang", "Wijaya", "male", "1968-09-09", "Sesak napas ringan", "J45.9"],
    ["putri", "Putri", "Ayu", "female", "2015-05-21", "Demam anak", "R50.9"],
    ["hendra", "Hendra", "Gunawan", "male", "1988-12-01", "Diare akut", "A09"],
    ["nur", "Nur", "Hidayah", "female", "1990-03-17", "Kontrol kehamilan", "Z34.9"],
  ];
  let created = 0;
  for (const [i, [id, given, family, gender, birthDate, complaint, icd]] of names.entries()) {
    const daysAgo = i * 3;
    const when = new Date(Date.now() - daysAgo * 86400000).toISOString();
    const exists = await repo.getById("Patient", id);
    if (!exists) {
      await repo.create({ resourceType: "Patient", id, active: true, identifier: [{ system: "urn:sehatfhir:kartu-berobat", value: `KB-${2000 + i}` }], name: [{ given: [given], family }], gender: gender as "male" | "female", birthDate });
      created++;
    }
    const encId = `kunjungan-${id}`;
    if (!(await repo.getById("Encounter", encId))) {
      await repo.create({ resourceType: "Encounter", id: encId, status: i < 3 ? "planned" : "finished", class: { system: "http://terminology.hl7.org/CodeSystem/v3-ActCode", code: "AMB", display: "ambulatory" }, subject: { reference: `Patient/${id}`, display: `${given} ${family}` }, period: { start: when }, reasonCode: [{ text: complaint }], queueNumber: `A-${String(21 + i).padStart(3, "0")}` });
    }
    const obsId = `obs-${id}-suhu`;
    if (!(await repo.getById("Observation", obsId))) {
      await repo.create({ resourceType: "Observation", id: obsId, status: "final", code: { coding: [{ system: "http://loinc.org", code: "8310-5", display: "Body temperature" }], text: "Suhu tubuh" }, subject: { reference: `Patient/${id}` }, encounter: { reference: `Encounter/${encId}` }, effectiveDateTime: when, valueQuantity: { value: 36.5 + (i % 4) * 0.6, unit: "Cel", system: "http://unitsofmeasure.org", code: "Cel" } });
    }
    const condId = `cond-${id}`;
    if (!(await repo.getById("Condition", condId))) {
      await repo.create({ resourceType: "Condition", id: condId, clinicalStatus: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/condition-clinical", code: "active" }] }, code: { coding: [{ system: "http://hl7.org/fhir/sid/icd-10", code: icd }], text: complaint }, subject: { reference: `Patient/${id}` }, encounter: { reference: `Encounter/${encId}` }, recordedDate: when });
    }
    const medId = `resep-${id}`;
    if (!(await repo.getById("MedicationRequest", medId))) {
      await repo.create({ resourceType: "MedicationRequest", id: medId, status: i < 2 ? "active" : i < 4 ? "on-hold" : "completed", intent: "order", medicationCodeableConcept: { text: i % 2 ? "Amoksisilin 500 mg" : "Parasetamol 500 mg" }, subject: { reference: `Patient/${id}`, display: `${given} ${family}` }, encounter: { reference: `Encounter/${encId}` }, authoredOn: when, dosageInstruction: [{ text: "3 kali sehari sesudah makan" }] });
    }
    const compId = `catatan-${id}`;
    if (!(await repo.getById("Composition", compId))) {
      await repo.create({ resourceType: "Composition", id: compId, status: "final", type: { coding: [{ system: "http://loinc.org", code: "11506-3", display: "Progress note" }], text: "Catatan SOAP" }, subject: { reference: `Patient/${id}` }, encounter: { reference: `Encounter/${encId}` }, date: when, author: [{ display: "dr. Ayu Lestari" }], title: `Catatan kunjungan ${given} ${family}`, section: [{ title: "Keluhan", text: { status: "generated", div: `<div xmlns="http://www.w3.org/1999/xhtml">${complaint}</div>` } }, { title: "Rencana", text: { status: "generated", div: `<div xmlns="http://www.w3.org/1999/xhtml">Obat sesuai resep, kontrol bila keluhan berlanjut.</div>` } }] });
    }
  }
  for (const w of [
    { name: "dr. Maya Kusuma", clinic: "Klinik Sehat Bersama", email: "maya@kliniksehat.id" },
    { name: "Budi Santoso", clinic: "RS Harapan Cirebon", email: "budi@rsharapan.id" },
    { name: "Sinta Dewi", clinic: "Klinik Ibu dan Anak", email: "sinta@klinikibu.id" },
  ]) await addWaitlist(w);
  return c.json({ status: "seed selesai", patientsCreated: created, totalSeedPatients: names.length });
});

// Admin patient CRUD
app.patch("/api/patients/:id", async (c) => {
  const user = c.get("user" as never) as { role: string } | undefined;
  const body = await c.req.json().catch(() => ({})) as { name?: string };
  const patient = await repo.getById("Patient", c.req.param("id")) as { name?: Array<{ given?: string[]; family?: string }> } | null;
  if (!patient) return c.json({ error: "Pasien tidak ditemukan." }, 404);
  if (body.name) { const parts = body.name.trim().split(" "); patient.name = [{ given: [parts[0]], family: parts.slice(1).join(" ") }]; }
  await repo.update(patient as never);
  return c.json({ status: "diperbarui" });
});
app.delete("/api/patients/:id", async (c) => {
  const patient = await repo.getById("Patient", c.req.param("id")) as { active?: boolean } | null;
  if (!patient) return c.json({ error: "Pasien tidak ditemukan." }, 404);
  patient.active = false;
  await repo.update(patient as never);
  return c.json({ status: "dinonaktifkan" });
});

// Admin CRUD for stock and poli (in-memory operational data)
app.patch("/api/stock/:id", async (c) => {
  const body = await c.req.json().catch(() => ({})) as { stock?: number };
  const item = STOCK.find((m) => m.id === c.req.param("id"));
  if (!item) return c.json({ error: "Obat tidak ditemukan." }, 404);
  if (typeof body.stock === "number") item.stock = body.stock;
  return c.json({ item });
});
app.post("/api/stock", async (c) => {
  const body = await c.req.json().catch(() => ({})) as { name?: string; unit?: string; stock?: number; min?: number };
  if (!body.name) return c.json({ error: "Nama obat wajib." }, 422);
  const item = { id: `obat-${Date.now()}`, name: body.name, unit: body.unit ?? "tablet", stock: body.stock ?? 0, min: body.min ?? 50 };
  STOCK.push(item);
  return c.json({ item }, 201);
});
app.delete("/api/stock/:id", async (c) => {
  const i = STOCK.findIndex((m) => m.id === c.req.param("id"));
  if (i < 0) return c.json({ error: "Obat tidak ditemukan." }, 404);
  STOCK.splice(i, 1);
  return c.json({ status: "dihapus" });
});
app.patch("/api/poli/:id", async (c) => {
  const body = await c.req.json().catch(() => ({})) as { doctor?: string; hours?: string; room?: string };
  const item = POLI.find((p) => p.id === c.req.param("id"));
  if (!item) return c.json({ error: "Poli tidak ditemukan." }, 404);
  Object.assign(item, body);
  return c.json({ item });
});

// Billing + QRIS simulation. Invoices derive from finished encounters:
// doctor fee + medicine. Pharmacist/cashier generates QRIS, simulate pay.
const invoices = new Map<string, Invoice>();
async function buildInvoices(): Promise<Invoice[]> {
  const encounters = await repo.search("Encounter", {}) as Array<{ id: string; status: string; queueNumber?: string; subject?: { display?: string } }>;
  for (const e of encounters.filter((x) => x.status === "finished")) {
    if (!invoices.has(e.id)) {
      invoices.set(e.id, buildInvoice({ id: e.id, queueNumber: e.queueNumber, patient: e.subject?.display ?? "-" }));
    }
  }
  for (const saved of await loadInvoices()) {
    const cur = invoices.get(saved.id.replace("INV-", ""));
    if (cur && saved.status === "paid") { cur.status = "paid"; cur.paidAt = saved.paidAt; cur.qris = saved.qris; }
  }
  return [...invoices.values()];
}
app.get("/api/billing", async (c) => c.json({ invoices: await buildInvoices() }));
app.post("/api/billing/:id/qris", async (c) => {
  await buildInvoices();
  const inv = [...invoices.values()].find((i) => i.id === c.req.param("id"));
  if (!inv) return c.json({ error: "Tagihan tidak ditemukan." }, 404);
  inv.qris = qrisPayload(inv.total); await saveInvoice(inv);
  return c.json({ invoice: inv });
});
app.post("/api/billing/:id/pay", async (c) => {
  await buildInvoices();
  const inv = [...invoices.values()].find((i) => i.id === c.req.param("id"));
  if (!inv) return c.json({ error: "Tagihan tidak ditemukan." }, 404);
  inv.status = "paid";
  inv.paidAt = new Date().toISOString(); await saveInvoice(inv);
  return c.json({ invoice: inv });
});
app.get("/api/reports/revenue", async (c) => {
  const list = await buildInvoices();
  return c.json({ ...revenueSummary(list), invoices: list });
});
const auditTrail: ReturnType<typeof auditEntry>[] = [];
app.get("/api/audit", async (c) => c.json({ entries: auditTrail.slice(-100).reverse() }));
app.get("/api/reports/owner", async (c) => {
  const list = await buildInvoices();
  const encounters = await repo.search("Encounter", {}) as Array<{ status: string }>;
  return c.json({ ...revenueSummary(list), visits: encounters.length, lowStock: lowStock(STOCK).length });
});
app.get("/api/permissions", async (c) => c.json({ permissions: await loadPermissions() }));
app.put("/api/permissions", async (c) => {
  const body = await c.req.json().catch(() => ({})) as { permissions?: Record<string, string[]> };
  if (!body.permissions) return c.json({ error: "permissions wajib." }, 422);
  await savePermissions(body.permissions);
  return c.json({ permissions: await loadPermissions() });
});
app.get("/api/reports/hourly", async (c) => {
  const encounters = await repo.search("Encounter", {}) as Array<{ period?: { start?: string } }>;
  const hours = Array.from({ length: 11 }, (_, i) => ({ hour: String(7 + i).padStart(2, "0"), visits: 0 }));
  for (const e of encounters) {
    const h = e.period?.start ? new Date(e.period.start).getHours() : 9;
    const slot = hours.find((x) => Number(x.hour) === h);
    if (slot) slot.visits += 1;
  }
  return c.json({ hours });
});
