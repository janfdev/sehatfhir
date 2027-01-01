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
import { repo } from "./store";

export const app = new Hono();

// CORS on every route: the web app health-checks /health cross-origin.
app.use("*", cors());

app.get("/health", (c) => c.json({ status: "ok", service: "sehatfhir-api" }));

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

interface WaitlistEntry { name: string; clinic: string; email: string; at: string }
const waitlist: WaitlistEntry[] = [];

app.post("/api/waitlist", async (c) => {
  const input = (await c.req.json().catch(() => null)) as Partial<WaitlistEntry> | null;
  const name = input?.name?.trim() ?? "";
  const clinic = input?.clinic?.trim() ?? "";
  const email = input?.email?.trim().toLowerCase() ?? "";
  if (!name || !clinic || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return c.json({ error: "Nama, nama klinik, dan email yang valid wajib diisi." }, 422);
  }
  if (!waitlist.some((entry) => entry.email === email)) {
    waitlist.push({ name, clinic, email, at: new Date().toISOString() });
  }
  return c.json({ status: "terdaftar", position: waitlist.findIndex((e) => e.email === email) + 1 }, 201);
});

const port = Number(process.env.PORT ?? 3001);

export default {
  port,
  fetch: app.fetch,
};
