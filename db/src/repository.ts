import {
  assertValidResource,
  type FhirResource,
} from "@sehatfhir/fhir";

export interface AuditEntry {
  actor: string;
  role: string;
  action: "create" | "read" | "search";
  resourceType: string;
  resourceId?: string;
  at: string;
}

export interface FhirRepository {
  create(resource: FhirResource): Promise<FhirResource>;
  getById(
    resourceType: FhirResource["resourceType"],
    id: string,
  ): Promise<FhirResource | undefined>;
  search(
    resourceType: FhirResource["resourceType"],
    filters: { name?: string; identifier?: string; patient?: string },
  ): Promise<FhirResource[]>;
  update(resource: FhirResource): Promise<FhirResource>;
  appendAudit(entry: Omit<AuditEntry, "at">): Promise<void>;
  listAudit(): Promise<AuditEntry[]>;
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/**
 * Local-development repository with the same contract the Postgres/Drizzle
 * adapter will implement. Validation runs here, at the storage boundary, so
 * no caller can persist an invalid resource (invariant
 * validated_before_storage).
 */
export class InMemoryFhirRepository implements FhirRepository {
  private readonly store = new Map<string, FhirResource>();
  private readonly audit: AuditEntry[] = [];
  private sequence = 0;

  async create(resource: FhirResource): Promise<FhirResource> {
    assertValidResource(resource);
    const stored = clone(resource);
    if (!stored.id) {
      this.sequence += 1;
      stored.id = `${stored.resourceType.toLowerCase()}-${this.sequence}`;
    }
    const key = `${stored.resourceType}/${stored.id}`;
    if (this.store.has(key)) {
      throw new Error(`${key} already exists`);
    }
    this.store.set(key, stored);
    return clone(stored);
  }

  async getById(
    resourceType: FhirResource["resourceType"],
    id: string,
  ): Promise<FhirResource | undefined> {
    const found = this.store.get(`${resourceType}/${id}`);
    return found ? clone(found) : undefined;
  }

  async search(
    resourceType: FhirResource["resourceType"],
    filters: { name?: string; identifier?: string; patient?: string },
  ): Promise<FhirResource[]> {
    const results: FhirResource[] = [];
    for (const resource of this.store.values()) {
      if (resource.resourceType !== resourceType) continue;
      if (filters.name && resource.resourceType === "Patient") {
        const haystack = (resource.name ?? [])
          .flatMap((name) => [name.family ?? "", ...(name.given ?? []), name.text ?? ""])
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(filters.name.toLowerCase())) continue;
      }
      if (filters.patient) {
        const subject = (resource as { subject?: { reference?: string } }).subject;
        if (subject?.reference !== `Patient/${filters.patient}`) continue;
      }
      if (filters.identifier && resource.resourceType === "Patient") {
        const matches = (resource.identifier ?? []).some(
          (identifier) => identifier.value === filters.identifier,
        );
        if (!matches) continue;
      }
      results.push(clone(resource));
    }
    return results;
  }

  async update(resource: FhirResource): Promise<FhirResource> {
    assertValidResource(resource);
    if (!resource.id) throw new Error("update needs id");
    const key = `${resource.resourceType}/${resource.id}`;
    if (!this.store.has(key)) throw new Error(`${key} not found`);
    this.store.set(key, clone(resource));
    return clone(resource);
  }

  async appendAudit(entry: Omit<AuditEntry, "at">): Promise<void> {
    this.audit.push({ ...entry, at: new Date().toISOString() });
  }

  async listAudit(): Promise<AuditEntry[]> {
    return clone(this.audit);
  }
}
