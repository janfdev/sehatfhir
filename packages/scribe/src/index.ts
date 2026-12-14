/**
 * AI scribe draft contract.
 *
 * The scribe only ever produces a *draft* for doctor review. It has no
 * storage dependency by design (see .ael/system.k, invariant
 * human_review_before_soap_saved): persisting an approved draft as a FHIR
 * Composition is the web app's review operation.
 *
 * STT/LLM provider integration is intentionally not implemented yet;
 * the provider choice is an open decision in spek-sehatfhir.md.
 */

export interface SoapDraft {
  subjective: string;
  objective: string;
  assessment: string;
  plan: string;
  /** Candidate ICD-10 codes extracted from the transcript, for review. */
  candidateIcd10: string[];
}

export interface SoapDraftValidation {
  valid: boolean;
  problems: string[];
}

const ICD10 = /^[A-Z][0-9]{2}(\.[0-9A-Z]{1,4})?$/;

export function validateSoapDraft(input: unknown): SoapDraftValidation {
  const problems: string[] = [];
  if (typeof input !== "object" || input === null) {
    return { valid: false, problems: ["draft must be an object"] };
  }
  const draft = input as Record<string, unknown>;
  for (const section of ["subjective", "objective", "assessment", "plan"]) {
    if (typeof draft[section] !== "string" || draft[section].trim().length === 0) {
      problems.push(`${section} must be a non-empty string`);
    }
  }
  if (!Array.isArray(draft.candidateIcd10)) {
    problems.push("candidateIcd10 must be an array");
  } else {
    for (const code of draft.candidateIcd10) {
      if (typeof code !== "string" || !ICD10.test(code)) {
        problems.push(`candidateIcd10 entry "${String(code)}" is not an ICD-10 code`);
      }
    }
  }
  return { valid: problems.length === 0, problems };
}
