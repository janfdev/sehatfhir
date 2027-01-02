import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export const roleSchema = z.enum(["admin", "owner", "it", "doctor", "nurse", "pharmacist"]);
export type Role = z.infer<typeof roleSchema>;
export interface SessionUser { id: string; email: string; name: string; role: Role }

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 32).toString("hex")}`;
}
export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = scryptSync(password, salt, 32);
  return timingSafeEqual(candidate, Buffer.from(hash, "hex"));
}

const secret = () => process.env.SESSION_SECRET ?? "sehatfhir-dev-secret-change-me";
export function signToken(user: SessionUser): string {
  const payload = Buffer.from(JSON.stringify({ ...user, exp: Date.now() + 12 * 3600_000 })).toString("base64url");
  const sig = createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}
export function verifyToken(token: string | undefined): SessionUser | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = createHmac("sha256", secret()).update(payload).digest("base64url");
  if (sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (data.exp < Date.now()) return null;
    return { id: data.id, email: data.email, name: data.name, role: data.role };
  } catch { return null; }
}

export const loginSchema = z.object({ email: z.email(), password: z.string().min(1) });
export const waitlistSchema = z.object({
  name: z.string().trim().min(2), clinic: z.string().trim().min(2), email: z.email(),
});
export const registerSchema = z.object({
  name: z.string().trim().min(2),
  gender: z.enum(["male", "female"]),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  complaint: z.string().trim().min(2),
  phone: z.string().trim().optional(),
});
export const queuePatchSchema = z.object({
  status: z.enum(["planned", "arrived", "in-progress", "finished", "cancelled"]),
});
export const pharmacyPatchSchema = z.object({
  status: z.enum(["active", "on-hold", "completed", "stopped"]),
});
