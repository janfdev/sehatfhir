export function lowStock<T extends { stock: number; min: number }>(items: T[]): T[] {
  return items.filter((i) => i.stock < i.min);
}
export function itemizedTotal(items: Array<{ name?: string; qty: number; unitPrice: number }>): number {
  return items.reduce((a, i) => a + i.qty * i.unitPrice, 0);
}
export function auditEntry(actor: string, role: string, action: string, resourceType: string, resourceId: string) {
  return { actor, role, action, resourceType, resourceId, createdAt: new Date().toISOString() };
}
