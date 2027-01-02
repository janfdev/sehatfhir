import { and, eq } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";
import { assertValidResource, type FhirResource } from "@sehatfhir/fhir";
import type { AuditEntry, FhirRepository } from "./repository";
import { auditLog, fhirResources, users, waitlist } from "./schema";

export type Db = NodePgDatabase;

export function createDb(connectionString: string): { db: Db; pool: pg.Pool } {
  const pool = new pg.Pool({ connectionString, max: 5 });
  return { db: drizzle(pool), pool };
}

export async function ensureSchema(db: Db): Promise<void> {
  const { sql } = await import("drizzle-orm");
  await db.execute(sql`CREATE TABLE IF NOT EXISTS fhir_resources (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    resource_type text NOT NULL, resource_id text NOT NULL,
    patient_id text, encounter_id text, code text,
    resource jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE(resource_type, resource_id))`);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS fhir_resources_patient_idx ON fhir_resources(patient_id)`);
  await db.execute(sql`CREATE TABLE IF NOT EXISTS audit_log (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(), actor text NOT NULL,
    role text NOT NULL, action text NOT NULL, resource_type text NOT NULL,
    resource_id text, created_at timestamptz NOT NULL DEFAULT now())`);
  await db.execute(sql`CREATE TABLE IF NOT EXISTS users (
    id text PRIMARY KEY, email text NOT NULL UNIQUE, name text NOT NULL,
    role text NOT NULL, password_hash text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now())`);
  await db.execute(sql`CREATE TABLE IF NOT EXISTS waitlist (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL,
    clinic text NOT NULL, email text NOT NULL UNIQUE,
    created_at timestamptz NOT NULL DEFAULT now())`);
  await db.execute(sql`CREATE TABLE IF NOT EXISTS invoices (
    id text PRIMARY KEY, encounter_id text NOT NULL, patient_id text,
    doctor_fee int NOT NULL, medicine_fee int NOT NULL, total int NOT NULL,
    status text NOT NULL DEFAULT 'unpaid', qris_payload text, paid_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now())`);
  await db.execute(sql`CREATE TABLE IF NOT EXISTS invoice_items (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(), invoice_id text NOT NULL,
    name text NOT NULL, qty int NOT NULL DEFAULT 1, unit_price int NOT NULL)`);
  await db.execute(sql`CREATE TABLE IF NOT EXISTS payments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(), invoice_id text NOT NULL,
    method text NOT NULL DEFAULT 'qris', amount int NOT NULL,
    status text NOT NULL DEFAULT 'paid', paid_at timestamptz NOT NULL DEFAULT now())`);
  await db.execute(sql`CREATE TABLE IF NOT EXISTS medicine_stock (
    id text PRIMARY KEY, name text NOT NULL, unit text NOT NULL DEFAULT 'tablet',
    stock int NOT NULL DEFAULT 0, min_stock int NOT NULL DEFAULT 50, price int NOT NULL DEFAULT 0)`);
  await db.execute(sql`CREATE TABLE IF NOT EXISTS role_permissions (
    role text PRIMARY KEY, features jsonb NOT NULL)`);
  await db.execute(sql`CREATE TABLE IF NOT EXISTS poli_schedules (
    id text PRIMARY KEY, poli text NOT NULL, doctor text NOT NULL,
    hours text NOT NULL, room text NOT NULL, quota int NOT NULL DEFAULT 30)`);
}

function patientIdOf(r: FhirResource): string | null {
  if (r.resourceType === "Patient") return r.id ?? null;
  const ref = (r as { subject?: { reference?: string } }).subject?.reference;
  return ref?.startsWith("Patient/") ? ref.slice(8) : null;
}

export class PostgresFhirRepository implements FhirRepository {
  constructor(private db: Db) {}

  async create(resource: FhirResource): Promise<FhirResource> {
    assertValidResource(resource);
    const stored = { ...resource, id: resource.id ?? `${resource.resourceType.toLowerCase()}-${crypto.randomUUID().slice(0, 8)}` };
    await this.db.insert(fhirResources).values({
      resourceType: stored.resourceType, resourceId: stored.id!,
      patientId: patientIdOf(stored), resource: stored,
    });
    return stored;
  }

  async update(resource: FhirResource): Promise<FhirResource> {
    assertValidResource(resource);
    if (!resource.id) throw new Error("update needs id");
    const rows = await this.db.update(fhirResources)
      .set({ resource, patientId: patientIdOf(resource), updatedAt: new Date() })
      .where(and(eq(fhirResources.resourceType, resource.resourceType), eq(fhirResources.resourceId, resource.id)))
      .returning({ id: fhirResources.id });
    if (!rows.length) throw new Error(`${resource.resourceType}/${resource.id} not found`);
    return resource;
  }

  async getById(resourceType: FhirResource["resourceType"], id: string) {
    const rows = await this.db.select().from(fhirResources)
      .where(and(eq(fhirResources.resourceType, resourceType), eq(fhirResources.resourceId, id))).limit(1);
    return rows[0]?.resource as FhirResource | undefined;
  }

  async search(resourceType: FhirResource["resourceType"], filters: { name?: string; identifier?: string; patient?: string }) {
    const conds = [eq(fhirResources.resourceType, resourceType)];
    if (filters.patient) conds.push(eq(fhirResources.patientId, filters.patient));
    const rows = await this.db.select().from(fhirResources).where(and(...conds));
    let out = rows.map((r) => r.resource as FhirResource);
    if (filters.name) out = out.filter((r) => JSON.stringify(r).toLowerCase().includes(filters.name!.toLowerCase()));
    if (filters.identifier) out = out.filter((r) => JSON.stringify(r).includes(filters.identifier!));
    return out;
  }

  async appendAudit(entry: Omit<AuditEntry, "at">): Promise<void> {
    await this.db.insert(auditLog).values({ ...entry });
  }

  async listAudit(): Promise<AuditEntry[]> {
    const rows = await this.db.select().from(auditLog);
    return rows.map((r) => ({ actor: r.actor, role: r.role, action: r.action as AuditEntry["action"], resourceType: r.resourceType, resourceId: r.resourceId ?? undefined, at: r.createdAt.toISOString() }));
  }
}

export { users, waitlist };
