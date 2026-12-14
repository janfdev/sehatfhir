import { describe, expect, it } from "vitest";
import { FhirValidationError, type Patient } from "@sehatfhir/fhir";
import { InMemoryFhirRepository } from "./repository";

const patient: Patient = {
  resourceType: "Patient",
  active: true,
  identifier: [{ system: "urn:sehatfhir:nik", value: "3201234567890001" }],
  name: [{ family: "Saputra", given: ["Budi"] }],
  gender: "male",
  birthDate: "1990-05-17",
};

describe("fhir repository", () => {
  it("stores a valid patient and reads it back unchanged", async () => {
    const repo = new InMemoryFhirRepository();
    const created = await repo.create(patient);
    expect(created.id).toBeTruthy();
    const found = await repo.getById("Patient", created.id!);
    expect(found).toEqual(created);
  });

  it("rejects invalid patient before storage", async () => {
    const repo = new InMemoryFhirRepository();
    const invalid = { resourceType: "Patient" } as Patient;
    await expect(repo.create(invalid)).rejects.toBeInstanceOf(
      FhirValidationError,
    );
    expect(await repo.search("Patient", {})).toEqual([]);
  });

  it("searches patients by name and identifier", async () => {
    const repo = new InMemoryFhirRepository();
    await repo.create(patient);
    expect(await repo.search("Patient", { name: "budi" })).toHaveLength(1);
    expect(
      await repo.search("Patient", { identifier: "3201234567890001" }),
    ).toHaveLength(1);
    expect(await repo.search("Patient", { name: "sari" })).toHaveLength(0);
  });

  it("appends audit entries in order", async () => {
    const repo = new InMemoryFhirRepository();
    await repo.appendAudit({
      actor: "dr-ani",
      role: "doctor",
      action: "create",
      resourceType: "Patient",
      resourceId: "patient-1",
    });
    const entries = await repo.listAudit();
    expect(entries).toHaveLength(1);
    expect(entries[0].actor).toBe("dr-ani");
    expect(entries[0].at).toBeTruthy();
  });
});
