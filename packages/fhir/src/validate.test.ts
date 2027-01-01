import { describe, expect, it } from "vitest";
import { validateEncounter, validatePatient, validateResource } from "./validate";

const validPatient = {
  resourceType: "Patient",
  active: true,
  identifier: [{ system: "urn:sehatfhir:nik", value: "3201234567890001" }],
  name: [{ family: "Saputra", given: ["Budi"] }],
  gender: "male",
  birthDate: "1990-05-17",
};

describe("patient validation", () => {
  it("accepts a valid patient", () => {
    expect(validatePatient(validPatient)).toEqual({ valid: true, issues: [] });
  });

  it("rejects a patient without a name", () => {
    const result = validatePatient({ resourceType: "Patient" });
    expect(result.valid).toBe(false);
    expect(result.issues[0].expression).toEqual(["Patient.name"]);
  });

  it("rejects an impossible birth date", () => {
    const result = validatePatient({ ...validPatient, birthDate: "1990-02-30" });
    expect(result.valid).toBe(false);
  });

  it("rejects an unknown gender value", () => {
    const result = validatePatient({ ...validPatient, gender: "alien" });
    expect(result.valid).toBe(false);
  });
});

describe("encounter validation", () => {
  const validEncounter = {
    resourceType: "Encounter",
    status: "in-progress",
    class: {
      system: "http://terminology.hl7.org/CodeSystem/v3-ActCode",
      code: "AMB",
    },
    subject: { reference: "Patient/patient-1" },
    period: { start: "2026-12-14T09:00:00+07:00" },
  };

  it("accepts a valid encounter", () => {
    expect(validateEncounter(validEncounter).valid).toBe(true);
  });

  it("rejects an encounter without a patient subject", () => {
    const { subject: _subject, ...withoutSubject } = validEncounter;
    expect(validateEncounter(withoutSubject).valid).toBe(false);
  });

  it("rejects an encounter ending before it starts", () => {
    const result = validateEncounter({
      ...validEncounter,
      period: {
        start: "2026-12-14T10:00:00+07:00",
        end: "2026-12-14T09:00:00+07:00",
      },
    });
    expect(result.valid).toBe(false);
  });
});

describe("resource dispatch", () => {
  it("rejects unsupported resource types", () => {
    const result = validateResource({ resourceType: "AllergyIntolerance" });
    expect(result.valid).toBe(false);
    expect(result.issues[0].code).toBe("not-supported");
  });
});
