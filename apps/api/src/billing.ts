export interface Invoice {
  id: string;
  patient: string;
  queue: string;
  doctorFee: number;
  medicineFee: number;
  total: number;
  status: "unpaid" | "paid";
  qris?: string;
  paidAt?: string;
}

export function buildInvoice(e: { id: string; queueNumber?: string; patient: string }): Invoice {
  const doctorFee = Number(process.env.DOCTOR_FEE ?? 150000);
  const medicineFee = 45000 + (e.queueNumber ? parseInt(e.queueNumber.replace(/\D/g, ""), 10) % 5 : 0) * 10000;
  return {
    id: `INV-${e.id}`,
    patient: e.patient,
    queue: e.queueNumber ?? "-",
    doctorFee,
    medicineFee,
    total: doctorFee + medicineFee,
    status: "unpaid",
  };
}

export function qrisPayload(total: number): string {
  return `00020101021226670018ID.CO.QRIS.WWW0118936009153123456789020303UMI520454115303360540${total}5802ID5911SEHATFHIR6007CIREBON61054511162070703A016304ABCD`;
}

export function revenueSummary(list: Invoice[]) {
  const paid = list.filter((i) => i.status === "paid");
  return {
    totalRevenue: paid.reduce((a, i) => a + i.total, 0),
    paidCount: paid.length,
    unpaidCount: list.length - paid.length,
  };
}
