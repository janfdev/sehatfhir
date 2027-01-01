import {
  FhirValidationError,
  toOperationOutcome,
  type Encounter,
  type FhirResource,
  type OperationOutcome,
  type Patient,
} from "@sehatfhir/fhir";
import type { FhirRepository } from "@sehatfhir/db";

export interface FhirResponse {
  status: number;
  body: FhirResource | OperationOutcome | FhirBundle;
}

export interface FhirBundle {
  resourceType: "Bundle";
  type: "searchset";
  total: number;
  entry: Array<{ resource: FhirResource }>;
}

/**
 * Local scaffold actor. Session auth + RBAC are a later milestone; until
 * then every audit entry is honestly attributed to this placeholder instead
 * of pretending a real user acted.
 */
const LOCAL_ACTOR = { actor: "local-dev", role: "admin" } as const;

function notFound(resourceType: string, id: string): FhirResponse {
  return {
    status: 404,
    body: toOperationOutcome([
      {
        severity: "error",
        code: "not-found",
        diagnostics: `${resourceType}/${id} does not exist`,
      },
    ]),
  };
}

async function createResource(
  repo: FhirRepository,
  resource: FhirResource,
): Promise<FhirResponse> {
  try {
    const created = await repo.create(resource);
    await repo.appendAudit({
      ...LOCAL_ACTOR,
      action: "create",
      resourceType: created.resourceType,
      resourceId: created.id,
    });
    return { status: 201, body: created };
  } catch (error) {
    if (error instanceof FhirValidationError) {
      return { status: 422, body: error.toOperationOutcome() };
    }
    throw error;
  }
}

export function createPatient(
  repo: FhirRepository,
  input: unknown,
): Promise<FhirResponse> {
  return createResource(repo, input as Patient);
}

export function createEncounter(
  repo: FhirRepository,
  input: unknown,
): Promise<FhirResponse> {
  return createResource(repo, input as Encounter);
}

export async function getPatient(
  repo: FhirRepository,
  id: string,
): Promise<FhirResponse> {
  const patient = await repo.getById("Patient", id);
  await repo.appendAudit({
    ...LOCAL_ACTOR,
    action: "read",
    resourceType: "Patient",
    resourceId: id,
  });
  if (!patient) return notFound("Patient", id);
  return { status: 200, body: patient };
}

export async function searchPatients(
  repo: FhirRepository,
  filters: { name?: string; identifier?: string },
): Promise<FhirResponse> {
  const patients = await repo.search("Patient", filters);
  await repo.appendAudit({
    ...LOCAL_ACTOR,
    action: "search",
    resourceType: "Patient",
  });
  return {
    status: 200,
    body: {
      resourceType: "Bundle",
      type: "searchset",
      total: patients.length,
      entry: patients.map((resource) => ({ resource })),
    },
  };
}

export function createClinical(
  repo: FhirRepository,
  input: unknown,
): Promise<FhirResponse> {
  return createResource(repo, input as FhirResource);
}

export async function searchClinical(
  repo: FhirRepository,
  resourceType: FhirResource["resourceType"],
  patient?: string,
): Promise<FhirResponse> {
  const resources = await repo.search(resourceType, { patient });
  await repo.appendAudit({ ...LOCAL_ACTOR, action: "search", resourceType });
  return {
    status: 200,
    body: {
      resourceType: "Bundle",
      type: "searchset",
      total: resources.length,
      entry: resources.map((resource) => ({ resource })),
    },
  };
}
