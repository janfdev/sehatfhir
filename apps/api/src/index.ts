import { Hono } from "hono";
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
import { addWaitlist, findUser, listWaitlist, repo, storageMode } from "./store";
import { loginSchema, pharmacyPatchSchema, queuePatchSchema, registerSchema, signToken, verifyPassword, verifyToken, waitlistSchema, type SessionUser } from "./auth";

export const app = new Hono();

// CORS on every route: the web app health-checks /health cross-origin.
app.use("*", cors());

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

app.get("/", (c) =>
  c.json({
    name: "SehatFHIR API",
    fhir: "R4",
    endpoints: [
      "POST /api/fhir/Patient",
      "GET /api/fhir/Patient?name=&identifier=",
      "GET /api/fhir/Patient/:id",
      "POST /api/fhir/Encounter",
      "POST /api/fhir/Observation",
      "POST /api/fhir/Condition",
      "POST /api/fhir/MedicationRequest",
      "POST /api/fhir/Composition",
      "GET /api/fhir/:type?patient=<id>",
    ],
  }),
);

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

app.post("/api/auth/login", async (c) => {
  const parsed = loginSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Email dan kata sandi wajib diisi." }, 422);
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
