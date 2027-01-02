import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * Storage model (decision: store_fhir_json_with_indexes in .ael/system.k).
 * Each validated FHIR resource is stored as JSON, with a few index columns
 * extracted for search. The Postgres adapter is not wired yet; the local
 * scaffold runs on InMemoryFhirRepository with the same contract.
 */
export const fhirResources = pgTable(
  "fhir_resources",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    resourceType: text("resource_type").notNull(),
    resourceId: text("resource_id").notNull(),
    patientId: text("patient_id"),
    encounterId: text("encounter_id"),
    code: text("code"),
    resource: jsonb("resource").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("fhir_resources_type_id_idx").on(table.resourceType, table.resourceId),
    index("fhir_resources_patient_idx").on(table.patientId),
    index("fhir_resources_encounter_idx").on(table.encounterId),
  ],
);

export const auditLog = pgTable("audit_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  actor: text("actor").notNull(),
  role: text("role").notNull(),
  action: text("action").notNull(),
  resourceType: text("resource_type").notNull(),
  resourceId: text("resource_id"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  role: text("role").notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const waitlist = pgTable("waitlist", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  clinic: text("clinic").notNull(),
  email: text("email").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const invoices = pgTable("invoices", {
  id: text("id").primaryKey(),
  encounterId: text("encounter_id").notNull(),
  patientId: text("patient_id"),
  doctorFee: integer("doctor_fee").notNull(),
  medicineFee: integer("medicine_fee").notNull(),
  total: integer("total").notNull(),
  status: text("status").notNull().default("unpaid"),
  qrisPayload: text("qris_payload"),
  paidAt: timestamp("paid_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export const invoiceItems = pgTable("invoice_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  invoiceId: text("invoice_id").notNull(),
  name: text("name").notNull(),
  qty: integer("qty").notNull().default(1),
  unitPrice: integer("unit_price").notNull(),
});
export const payments = pgTable("payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  invoiceId: text("invoice_id").notNull(),
  method: text("method").notNull().default("qris"),
  amount: integer("amount").notNull(),
  status: text("status").notNull().default("paid"),
  paidAt: timestamp("paid_at", { withTimezone: true }).notNull().defaultNow(),
});
export const medicineStock = pgTable("medicine_stock", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  unit: text("unit").notNull().default("tablet"),
  stock: integer("stock").notNull().default(0),
  minStock: integer("min_stock").notNull().default(50),
  price: integer("price").notNull().default(0),
});
export const poliSchedules = pgTable("poli_schedules", {
  id: text("id").primaryKey(),
  poli: text("poli").notNull(),
  doctor: text("doctor").notNull(),
  hours: text("hours").notNull(),
  room: text("room").notNull(),
  quota: integer("quota").notNull().default(30),
});
export const rolePermissions = pgTable("role_permissions", {
  role: text("role").primaryKey(),
  features: jsonb("features").notNull(),
});
