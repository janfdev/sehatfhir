export const FEATURES = [
  "hari-ini", "antrean", "pasien", "ruang-periksa", "resep", "jadwal",
  "stok", "layar", "kasir", "laporan", "dokter", "waiting-list", "pengaturan",
] as const;
export const ROLES = ["admin", "owner", "it", "doctor", "nurse", "pharmacist"] as const;
export type PermissionMap = Record<string, string[]>;

export const DEFAULT_PERMISSIONS: PermissionMap = {
  admin: [...FEATURES, "permission"],
  owner: ["hari-ini", "kasir", "laporan", "pengaturan"],
  it: ["hari-ini", "dokter", "permission", "pengaturan"],
  doctor: ["hari-ini", "antrean", "pasien", "ruang-periksa", "resep", "jadwal", "layar", "laporan", "pengaturan"],
  nurse: ["hari-ini", "antrean", "pasien", "jadwal", "layar", "pengaturan"],
  pharmacist: ["hari-ini", "resep", "stok", "layar", "kasir", "pengaturan"],
};

export function canAccess(map: PermissionMap, role: string, feature: string): boolean {
  if (role === "admin") return true;
  return (map[role] ?? []).includes(feature);
}

export function setPermission(map: PermissionMap, role: string, feature: string, allowed: boolean): PermissionMap {
  const next: PermissionMap = Object.fromEntries(Object.entries(map).map(([k, v]) => [k, [...v]]));
  const list = new Set(next[role] ?? []);
  if (allowed) list.add(feature); else list.delete(feature);
  next[role] = [...list];
  return next;
}
