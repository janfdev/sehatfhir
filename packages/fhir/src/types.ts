/**
 * Minimal HL7 FHIR R4 resource shapes used by SehatFHIR.
 * Only the fields the MVP reads/writes are typed; unknown FHIR fields are
 * preserved as-is because resources are stored as JSON.
 */

export interface Coding {
  system?: string;
  code?: string;
  display?: string;
}

export interface CodeableConcept {
  coding?: Coding[];
  text?: string;
}

export interface Reference {
  reference?: string;
  display?: string;
}

export interface Identifier {
  system?: string;
  value?: string;
}

export interface HumanName {
  family?: string;
  given?: string[];
  text?: string;
}

export interface ContactPoint {
  system?: "phone" | "email" | "url" | "sms" | "other";
  value?: string;
  use?: "home" | "work" | "temp" | "old" | "mobile";
}

export interface Patient {
  resourceType: "Patient";
  id?: string;
  active?: boolean;
  identifier?: Identifier[];
  name?: HumanName[];
  telecom?: ContactPoint[];
  gender?: "male" | "female" | "other" | "unknown";
  birthDate?: string;
  [key: string]: unknown;
}

export type EncounterStatus =
  | "planned"
  | "arrived"
  | "triaged"
  | "in-progress"
  | "onleave"
  | "finished"
  | "cancelled"
  | "entered-in-error"
  | "unknown";

export interface Encounter {
  resourceType: "Encounter";
  id?: string;
  status: EncounterStatus;
  class: Coding;
  subject?: Reference;
  participant?: Array<{ individual?: Reference; type?: CodeableConcept[] }>;
  period?: { start?: string; end?: string };
  [key: string]: unknown;
}

export type FhirResource = Patient | Encounter;

export interface OperationOutcomeIssue {
  severity: "fatal" | "error" | "warning" | "information";
  code: string;
  diagnostics?: string;
  expression?: string[];
}

export interface OperationOutcome {
  resourceType: "OperationOutcome";
  issue: OperationOutcomeIssue[];
}
