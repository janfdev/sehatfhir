import { describe, expect, it } from "vitest";
import { buildInvoice, qrisPayload, revenueSummary } from "./billing";

describe("billing", () => {
  it("builds invoice from finished encounter", () => {
    const inv = buildInvoice({ id: "kunjungan-budi", queueNumber: "A-011", patient: "Budi Saputra" });
    expect(inv.total).toBe(inv.doctorFee + inv.medicineFee);
    expect(inv.status).toBe("unpaid");
  });
  it("qris payload contains total", () => {
    expect(qrisPayload(195000)).toContain("195000");
  });
  it("revenue summary counts paid only", () => {
    const s = revenueSummary([
      { total: 100, status: "paid" },
      { total: 50, status: "unpaid" },
    ] as never);
    expect(s.totalRevenue).toBe(100);
    expect(s.paidCount).toBe(1);
    expect(s.unpaidCount).toBe(1);
  });
});
