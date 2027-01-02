import { describe, expect, it } from "vitest";
import { lowStock, itemizedTotal, auditEntry } from "./ops";

describe("ops", () => {
  it("flags low stock", () => {
    expect(lowStock([{ name: "A", stock: 10, min: 50 }, { name: "B", stock: 100, min: 50 }]).map((x) => x.name)).toEqual(["A"]);
  });
  it("itemized total sums qty times price", () => {
    expect(itemizedTotal([{ name: "Jasa dokter", qty: 1, unitPrice: 150000 }, { name: "Parasetamol", qty: 10, unitPrice: 500 }])).toBe(155000);
  });
  it("audit entry keeps actor and role", () => {
    expect(auditEntry("ayu@sehatfhir.id", "doctor", "create", "Composition", "x")).toMatchObject({ actor: "ayu@sehatfhir.id", role: "doctor" });
  });
});
