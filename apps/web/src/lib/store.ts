import { InMemoryFhirRepository, type FhirRepository } from "@sehatfhir/db";

/**
 * Process-wide repository for the local scaffold. Swapping in the
 * Postgres/Drizzle adapter later only changes this file.
 */
const globalStore = globalThis as typeof globalThis & {
  sehatfhirRepo?: FhirRepository;
};

export const repo: FhirRepository =
  globalStore.sehatfhirRepo ?? new InMemoryFhirRepository();

globalStore.sehatfhirRepo = repo;
