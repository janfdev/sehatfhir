import { describe, expect, it } from "vitest";
import { InMemoryFhirRepository } from "@sehatfhir/db";
import { createEncounter, createPatient, getPatient } from "./fhir-service";
import { fhirJson } from "./respond";

const patientInput = {
  resourceType: "Patient",
  active: true,
  identifier: [{ system: "urn:sehatfhir:nik", value: "3201234567890001" }],
  name: [{ family: "Saputra", given: ["Budi"] }],
  gender: "male",
  birthDate: "1990-05-17",
};

describe("fhir service", () => {
  it("returns a pure fhir patient without an envelope", async () => {
    const repo = new InMemoryFhirRepository();
    const response = await createPatient(repo, patientInput);
    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      resourceType: "Patient",
      name: [{ family: "Saputra", given: ["Budi"] }],
    });
    expect(response.body).not.toHaveProperty("data");

    const http = fhirJson(response);
    expect(http.headers.get("content-type")).toBe("application/fhir+json");
  });

  it("answers invalid input with an operation outcome", async () => {
    const repo = new InMemoryFhirRepository();
    const response = await createPatient(repo, { resourceType: "Patient" });
    expect(response.status).toBe(422);
    expect(response.body).toMatchObject({ resourceType: "OperationOutcome" });
  });

  it("audits patient creation and reads", async () => {
    const repo = new InMemoryFhirRepository();
    const created = await createPatient(repo, patientInput);
    const id = (created.body as { id: string }).id;
    await getPatient(repo, id);
    const audit = await repo.listAudit();
    expect(audit.map((entry) => entry.action)).toEqual(["create", "read"]);
    expect(audit.every((entry) => entry.resourceId === id)).toBe(true);
  });

  it("creates an encounter for an existing patient reference", async () => {
    const repo = new InMemoryFhirRepository();
    const created = await createPatient(repo, patientInput);
    const patientId = (created.body as { id: string }).id;
    const response = await createEncounter(repo, {
      resourceType: "Encounter",
      status: "in-progress",
      class: {
        system: "http://terminology.hl7.org/CodeSystem/v3-ActCode",
        code: "AMB",
      },
      subject: { reference: `Patient/${patientId}` },
      period: { start: "2026-12-14T09:00:00+07:00" },
    });
    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ resourceType: "Encounter" });
  });
});

import { createClinical, searchClinical } from "./fhir-service";

describe("clinical resources", () => {
  it("stores observation, condition, medication and composition for a patient", async () => {
    const repo = new InMemoryFhirRepository();
    const created = await createPatient(repo, patientInput);
    const patientId = (created.body as { id: string }).id;
    const subject = { reference: `Patient/${patientId}` };
    const inputs = [
      { resourceType: "Observation", status: "final", code: { text: "Suhu tubuh" }, subject, valueQuantity: { value: 38.4, unit: "Cel" } },
      { resourceType: "Condition", code: { coding: [{ system: "http://hl7.org/fhir/sid/icd-10", code: "R50.9", display: "Fever" }] }, subject },
      { resourceType: "MedicationRequest", status: "active", intent: "order", medicationCodeableConcept: { text: "Parasetamol 500 mg" }, subject, dosageInstruction: [{ text: "3x sehari sesudah makan" }] },
      { resourceType: "Composition", status: "final", type: { text: "Catatan SOAP" }, subject, date: "2027-01-01T08:36:00+07:00", author: [{ display: "dr. Ayu" }], title: "Catatan kunjungan" },
    ];
    for (const input of inputs) {
      expect((await createClinical(repo, input)).status).toBe(201);
    }
    const bundle = await searchClinical(repo, "Observation", patientId);
    expect(bundle.body).toMatchObject({ resourceType: "Bundle", total: 1 });
    const invalid = await createClinical(repo, { resourceType: "Observation", status: "final" });
    expect(invalid.status).toBe(422);
  });
});
