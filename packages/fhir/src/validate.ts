import type {
  FhirResource,
  OperationOutcome,
  OperationOutcomeIssue,
} from "./types";

export interface ValidationResult {
  valid: boolean;
  issues: OperationOutcomeIssue[];
}

const FHIR_ID = /^[A-Za-z0-9\-.]{1,64}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const GENDERS = ["male", "female", "other", "unknown"];
const ENCOUNTER_STATUSES = [
  "planned",
  "arrived",
  "triaged",
  "in-progress",
  "onleave",
  "finished",
  "cancelled",
  "entered-in-error",
  "unknown",
];

function issue(
  code: string,
  diagnostics: string,
  expression: string,
): OperationOutcomeIssue {
  return { severity: "error", code, diagnostics, expression: [expression] };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function checkCommon(
  resource: Record<string, unknown>,
  expectedType: string,
  issues: OperationOutcomeIssue[],
): void {
  if (resource.resourceType !== expectedType) {
    issues.push(
      issue(
        "value",
        `resourceType must be "${expectedType}"`,
        `${expectedType}.resourceType`,
      ),
    );
  }
  if (resource.id !== undefined) {
    if (typeof resource.id !== "string" || !FHIR_ID.test(resource.id)) {
      issues.push(
        issue("value", "id must match the FHIR id pattern", `${expectedType}.id`),
      );
    }
  }
}

export function validatePatient(input: unknown): ValidationResult {
  const issues: OperationOutcomeIssue[] = [];
  if (!isRecord(input)) {
    return {
      valid: false,
      issues: [issue("structure", "Patient must be a JSON object", "Patient")],
    };
  }
  checkCommon(input, "Patient", issues);

  if (input.active !== undefined && typeof input.active !== "boolean") {
    issues.push(issue("value", "active must be a boolean", "Patient.active"));
  }

  const names = input.name;
  if (!Array.isArray(names) || names.length === 0) {
    issues.push(
      issue("required", "Patient.name is required", "Patient.name"),
    );
  } else {
    names.forEach((name, index) => {
      if (!isRecord(name)) {
        issues.push(
          issue("structure", "name must be an object", `Patient.name[${index}]`),
        );
        return;
      }
      const hasFamily = typeof name.family === "string" && name.family.length > 0;
      const hasGiven =
        Array.isArray(name.given) &&
        name.given.some((part) => typeof part === "string" && part.length > 0);
      const hasText = typeof name.text === "string" && name.text.length > 0;
      if (!hasFamily && !hasGiven && !hasText) {
        issues.push(
          issue(
            "required",
            "name needs family, given, or text",
            `Patient.name[${index}]`,
          ),
        );
      }
    });
  }

  if (input.gender !== undefined && !GENDERS.includes(String(input.gender))) {
    issues.push(
      issue(
        "value",
        `gender must be one of ${GENDERS.join(", ")}`,
        "Patient.gender",
      ),
    );
  }

  if (input.birthDate !== undefined) {
    const birthDate = String(input.birthDate);
    const parsed = new Date(`${birthDate}T00:00:00Z`);
    if (
      !DATE.test(birthDate) ||
      Number.isNaN(parsed.getTime()) ||
      parsed.toISOString().slice(0, 10) !== birthDate
    ) {
      issues.push(
        issue(
          "value",
          "birthDate must be a real date in YYYY-MM-DD form",
          "Patient.birthDate",
        ),
      );
    }
  }

  if (input.identifier !== undefined) {
    if (!Array.isArray(input.identifier)) {
      issues.push(
        issue("structure", "identifier must be an array", "Patient.identifier"),
      );
    } else {
      input.identifier.forEach((identifier, index) => {
        if (!isRecord(identifier) || typeof identifier.value !== "string" || identifier.value.length === 0) {
          issues.push(
            issue(
              "required",
              "identifier.value is required",
              `Patient.identifier[${index}].value`,
            ),
          );
        }
      });
    }
  }

  return { valid: issues.length === 0, issues };
}

export function validateEncounter(input: unknown): ValidationResult {
  const issues: OperationOutcomeIssue[] = [];
  if (!isRecord(input)) {
    return {
      valid: false,
      issues: [
        issue("structure", "Encounter must be a JSON object", "Encounter"),
      ],
    };
  }
  checkCommon(input, "Encounter", issues);

  if (!ENCOUNTER_STATUSES.includes(String(input.status))) {
    issues.push(
      issue(
        "value",
        `status must be one of ${ENCOUNTER_STATUSES.join(", ")}`,
        "Encounter.status",
      ),
    );
  }

  const encounterClass = input.class;
  if (
    !isRecord(encounterClass) ||
    typeof encounterClass.code !== "string" ||
    encounterClass.code.length === 0
  ) {
    issues.push(
      issue(
        "required",
        "Encounter.class.code is required (e.g. AMB for ambulatory)",
        "Encounter.class",
      ),
    );
  }

  const subject = input.subject;
  if (
    !isRecord(subject) ||
    typeof subject.reference !== "string" ||
    !/^Patient\/[A-Za-z0-9\-.]{1,64}$/.test(subject.reference)
  ) {
    issues.push(
      issue(
        "required",
        "Encounter.subject.reference must point to a Patient/<id>",
        "Encounter.subject",
      ),
    );
  }

  if (input.period !== undefined) {
    if (!isRecord(input.period)) {
      issues.push(
        issue("structure", "period must be an object", "Encounter.period"),
      );
    } else {
      const { start, end } = input.period;
      if (start !== undefined && Number.isNaN(Date.parse(String(start)))) {
        issues.push(
          issue("value", "period.start must be a date-time", "Encounter.period.start"),
        );
      }
      if (end !== undefined && Number.isNaN(Date.parse(String(end)))) {
        issues.push(
          issue("value", "period.end must be a date-time", "Encounter.period.end"),
        );
      }
      if (
        start !== undefined &&
        end !== undefined &&
        Date.parse(String(end)) < Date.parse(String(start))
      ) {
        issues.push(
          issue(
            "value",
            "period.end must not be before period.start",
            "Encounter.period",
          ),
        );
      }
    }
  }

  return { valid: issues.length === 0, issues };
}

function hasCode(value: unknown): boolean {
  if (!isRecord(value)) return false;
  if (typeof value.text === "string" && value.text.length > 0) return true;
  return (
    Array.isArray(value.coding) &&
    value.coding.some(
      (coding) => isRecord(coding) && typeof coding.code === "string" && coding.code.length > 0,
    )
  );
}

function patientReference(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.reference === "string" &&
    /^Patient\/[A-Za-z0-9\-.]{1,64}$/.test(value.reference)
  );
}

function validateClinical(
  input: unknown,
  type: string,
  required: Array<[string, (v: unknown) => boolean, string]>,
): ValidationResult {
  if (!isRecord(input)) {
    return { valid: false, issues: [issue("structure", `${type} must be a JSON object`, type)] };
  }
  const issues: OperationOutcomeIssue[] = [];
  checkCommon(input, type, issues);
  for (const [field, ok, message] of required) {
    if (!ok(input[field])) issues.push(issue("required", message, `${type}.${field}`));
  }
  return { valid: issues.length === 0, issues };
}

const nonEmpty = (v: unknown) => typeof v === "string" && v.length > 0;

export function validateObservation(input: unknown): ValidationResult {
  return validateClinical(input, "Observation", [
    ["status", nonEmpty, "Observation.status is required"],
    ["code", hasCode, "Observation.code needs text or a coding"],
    ["subject", patientReference, "Observation.subject must point to Patient/<id>"],
  ]);
}

export function validateCondition(input: unknown): ValidationResult {
  return validateClinical(input, "Condition", [
    ["code", hasCode, "Condition.code needs text or a coding (ICD-10)"],
    ["subject", patientReference, "Condition.subject must point to Patient/<id>"],
  ]);
}

export function validateMedicationRequest(input: unknown): ValidationResult {
  return validateClinical(input, "MedicationRequest", [
    ["status", nonEmpty, "MedicationRequest.status is required"],
    ["intent", nonEmpty, "MedicationRequest.intent is required"],
    ["medicationCodeableConcept", hasCode, "MedicationRequest.medicationCodeableConcept is required"],
    ["subject", patientReference, "MedicationRequest.subject must point to Patient/<id>"],
  ]);
}

export function validateComposition(input: unknown): ValidationResult {
  return validateClinical(input, "Composition", [
    ["status", nonEmpty, "Composition.status is required"],
    ["type", hasCode, "Composition.type is required"],
    ["date", nonEmpty, "Composition.date is required"],
    ["title", nonEmpty, "Composition.title is required"],
    ["author", (v) => Array.isArray(v) && v.length > 0, "Composition.author is required"],
    ["subject", patientReference, "Composition.subject must point to Patient/<id>"],
  ]);
}

/** Validate any resource type the MVP currently supports. */
export function validateResource(input: unknown): ValidationResult {
  if (isRecord(input)) {
    if (input.resourceType === "Patient") return validatePatient(input);
    if (input.resourceType === "Encounter") return validateEncounter(input);
    if (input.resourceType === "Observation") return validateObservation(input);
    if (input.resourceType === "Condition") return validateCondition(input);
    if (input.resourceType === "MedicationRequest") return validateMedicationRequest(input);
    if (input.resourceType === "Composition") return validateComposition(input);
  }
  return {
    valid: false,
    issues: [
      issue(
        "not-supported",
        "Supported resources: Patient, Encounter, Observation, Condition, MedicationRequest, Composition",
        "resourceType",
      ),
    ],
  };
}

export function toOperationOutcome(
  issues: OperationOutcomeIssue[],
): OperationOutcome {
  return { resourceType: "OperationOutcome", issue: issues };
}

export function assertValidResource(
  input: unknown,
): asserts input is FhirResource {
  const result = validateResource(input);
  if (!result.valid) {
    throw new FhirValidationError(result.issues);
  }
}

export class FhirValidationError extends Error {
  readonly issues: OperationOutcomeIssue[];

  constructor(issues: OperationOutcomeIssue[]) {
    super(issues.map((entry) => entry.diagnostics).join("; "));
    this.name = "FhirValidationError";
    this.issues = issues;
  }

  toOperationOutcome(): OperationOutcome {
    return toOperationOutcome(this.issues);
  }
}
