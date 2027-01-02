import { eq } from "drizzle-orm";
import {
  InMemoryFhirRepository, PostgresFhirRepository, createDb, ensureSchema,
  users, waitlist, type Db, type FhirRepository,
} from "@sehatfhir/db";
import { hashPassword, type Role } from "./auth";

export interface AppUser { id: string; email: string; name: string; role: Role; passwordHash: string }
export interface WaitlistRow { name: string; clinic: string; email: string }

const url = process.env.DATABASE_URL;
export const db: Db | null = url ? createDb(url).db : null;
export const repo: FhirRepository = db ? new PostgresFhirRepository(db) : new InMemoryFhirRepository();
export const storageMode = db ? "postgres" : "memory";

const memoryUsers: AppUser[] = [];
const memoryWaitlist: WaitlistRow[] = [];

export async function findUser(email: string): Promise<AppUser | undefined> {
  if (db) {
    const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
    return rows[0] as AppUser | undefined;
  }
  return memoryUsers.find((u) => u.email === email);
}

export async function addWaitlist(row: WaitlistRow): Promise<number> {
  if (db) {
    await db.insert(waitlist).values(row).onConflictDoNothing();
    const rows = await db.select().from(waitlist).orderBy(waitlist.createdAt);
    return rows.findIndex((r) => r.email === row.email) + 1;
  }
  if (!memoryWaitlist.some((e) => e.email === row.email)) memoryWaitlist.push(row);
  return memoryWaitlist.findIndex((e) => e.email === row.email) + 1;
}

export async function listWaitlist(): Promise<WaitlistRow[]> {
  if (db) return db.select({ name: waitlist.name, clinic: waitlist.clinic, email: waitlist.email }).from(waitlist).orderBy(waitlist.createdAt);
  return memoryWaitlist;
}

const seedUsers: Array<[string, string, string, Role, string]> = [
  ["admin", "admin@sehatfhir.id", "Admin SehatFHIR", "admin", "admin123"],
  ["dr-ayu", "ayu@sehatfhir.id", "dr. Ayu Lestari", "doctor", "dokter123"],
  ["sari", "sari@sehatfhir.id", "Sari Perawat", "nurse", "perawat123"],
  ["bimo", "bimo@sehatfhir.id", "Bimo Apoteker", "pharmacist", "apotek123"],
  ["owner", "owner@sehatfhir.id", "Pemilik Klinik", "owner", "owner123"],
  ["it", "it@sehatfhir.id", "Tim IT", "it", "it12345"],
];

export async function initStore(): Promise<void> {
  if (db) await ensureSchema(db);
  for (const [id, email, name, role, password] of seedUsers) {
    if (await findUser(email)) continue;
    const user = { id, email, name, role, passwordHash: hashPassword(password) };
    if (db) await db.insert(users).values(user).onConflictDoNothing();
    else memoryUsers.push(user);
  }
  const existing = await repo.search("Patient", {});
  if (existing.length) return;
  const people: Array<[string, string, string, string, string, string]> = [
    ["budi", "Budi", "Saputra", "male", "1990-05-17", "Demam dua hari"],
    ["ratna", "Ratna", "Wijaya", "female", "1994-09-03", "Kontrol tekanan darah"],
    ["agus", "Agus", "Pratama", "male", "1985-01-28", "Batuk dan pilek"],
    ["sinta", "Sinta", "Maharani", "female", "2001-07-12", "Nyeri perut"],
    ["dedi", "Dedi", "Kurniawan", "male", "1978-11-30", "Sakit kepala"],
    ["maya", "Maya", "Anggraini", "female", "1997-03-21", "Kontrol gula darah"],
  ];
  const statuses = ["in-progress", "arrived", "planned", "planned", "finished", "planned"] as const;
  for (const [index, [id, given, family, gender, birthDate, complaint]] of people.entries()) {
    await repo.create({
      resourceType: "Patient", id, active: true,
      identifier: [{ system: "urn:sehatfhir:kartu-berobat", value: `KB-${1000 + index}` }],
      name: [{ given: [given], family }], gender: gender as "male" | "female", birthDate,
    });
    await repo.create({
      resourceType: "Encounter", id: `kunjungan-${id}`, status: statuses[index],
      class: { system: "http://terminology.hl7.org/CodeSystem/v3-ActCode", code: "AMB", display: "ambulatory" },
      subject: { reference: `Patient/${id}`, display: `${given} ${family}` },
      period: { start: new Date().toISOString() }, reasonCode: [{ text: complaint }],
      queueNumber: `A-${String(11 + index).padStart(3, "0")}`,
    });
  }
}

void initStore().catch((e) => console.error("initStore failed", e));

export async function listUsers(): Promise<Array<Omit<AppUser, "passwordHash">>> {
  if (db) return db.select({ id: users.id, email: users.email, name: users.name, role: users.role }).from(users) as never;
  return memoryUsers.map(({ passwordHash: _p, ...u }) => u);
}
export async function createUser(user: AppUser): Promise<void> {
  if (db) await db.insert(users).values(user);
  else memoryUsers.push(user);
}
export async function updateUser(id: string, patch: Partial<Pick<AppUser, "name" | "email" | "role" | "passwordHash">>): Promise<void> {
  if (db) await db.update(users).set(patch).where(eq(users.id, id));
  else { const u = memoryUsers.find((x) => x.id === id); if (u) Object.assign(u, patch); }
}
export async function deleteUser(id: string): Promise<void> {
  if (db) await db.delete(users).where(eq(users.id, id));
  else { const i = memoryUsers.findIndex((x) => x.id === id); if (i >= 0) memoryUsers.splice(i, 1); }
}

import { invoices as invoicesTable, payments as paymentsTable } from "@sehatfhir/db";
import type { Invoice } from "./billing";

const memoryInvoices = new Map<string, Invoice>();
export async function saveInvoice(inv: Invoice): Promise<void> {
  memoryInvoices.set(inv.id, inv);
  if (!db) return;
  await db.insert(invoicesTable).values({
    id: inv.id, encounterId: inv.id.replace("INV-", ""), doctorFee: inv.doctorFee,
    medicineFee: inv.medicineFee, total: inv.total, status: inv.status,
    qrisPayload: inv.qris ?? null, paidAt: inv.paidAt ? new Date(inv.paidAt) : null,
  }).onConflictDoUpdate({ target: invoicesTable.id, set: { status: inv.status, qrisPayload: inv.qris ?? null, paidAt: inv.paidAt ? new Date(inv.paidAt) : null } });
  if (inv.status === "paid") {
    await db.insert(paymentsTable).values({ invoiceId: inv.id, method: "qris", amount: inv.total });
  }
}
export async function loadInvoices(): Promise<Invoice[]> {
  if (!db) return [...memoryInvoices.values()];
  const rows = await db.select().from(invoicesTable);
  return rows.map((r) => ({
    id: r.id, patient: "-", queue: "-", doctorFee: r.doctorFee, medicineFee: r.medicineFee,
    total: r.total, status: r.status as "paid" | "unpaid", qris: r.qrisPayload ?? undefined,
    paidAt: r.paidAt?.toISOString(),
  }));
}

import { rolePermissions } from "@sehatfhir/db";
import { DEFAULT_PERMISSIONS, type PermissionMap } from "./permissions";
let memoryPermissions: PermissionMap = structuredClone(DEFAULT_PERMISSIONS);
export async function loadPermissions(): Promise<PermissionMap> {
  if (!db) return memoryPermissions;
  const rows = await db.select().from(rolePermissions);
  if (!rows.length) return structuredClone(DEFAULT_PERMISSIONS);
  const map: PermissionMap = structuredClone(DEFAULT_PERMISSIONS);
  for (const r of rows) map[r.role] = r.features as string[];
  return map;
}
export async function savePermissions(map: PermissionMap): Promise<void> {
  memoryPermissions = map;
  if (!db) return;
  for (const [role, features] of Object.entries(map)) {
    await db.insert(rolePermissions).values({ role, features })
      .onConflictDoUpdate({ target: rolePermissions.role, set: { features } });
  }
}
