import { describe, expect, it } from "vitest";
import { DEFAULT_PERMISSIONS, canAccess, setPermission } from "./permissions";

describe("permissions", () => {
  it("owner can see reports but not clinical", () => {
    expect(canAccess(DEFAULT_PERMISSIONS, "owner", "laporan")).toBe(true);
    expect(canAccess(DEFAULT_PERMISSIONS, "owner", "ruang-periksa")).toBe(false);
  });
  it("admin can change a permission", () => {
    const next = setPermission(DEFAULT_PERMISSIONS, "pharmacist", "laporan", true);
    expect(canAccess(next, "pharmacist", "laporan")).toBe(true);
    expect(canAccess(DEFAULT_PERMISSIONS, "pharmacist", "laporan")).toBe(false);
  });
  it("admin always has access", () => {
    expect(canAccess(DEFAULT_PERMISSIONS, "admin", "apa-saja")).toBe(true);
  });
});
