import type { SupabaseClient } from "@supabase/supabase-js";

type CashEntry = { day: string; amount: number };

export type CashDay = { day: string; income: number; expense: number };

export function recentDays(today: string) {
  const date = Date.parse(today);
  return Array.from({ length: 7 }, (_, index) => new Date(date - (6 - index) * 86_400_000).toISOString().slice(0, 10));
}

export async function loadCashEntries(
  client: SupabaseClient, orgId: string, firstDay: string, today: string, direction: "income" | "expense",
): Promise<CashEntry[] | null> {
  const entries: CashEntry[] = [];
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    const base = direction === "income"
      ? client.from("payments").select("amount_idr, day:paid_on, invoice:invoices!inner(property:properties!inner(org_id))")
        .eq("invoice.property.org_id", orgId).eq("status", "verified")
        .gte("paid_on", firstDay).lte("paid_on", today)
      : client.from("expenses").select("amount_idr, day:spent_on, property:properties!inner(org_id)")
        .eq("property.org_id", orgId).gte("spent_on", firstDay).lte("spent_on", today);
    const { data, error } = await base.order("id").range(offset, offset + pageSize - 1);
    if (error || !data) return null;
    for (const row of data) entries.push({ amount: Number(row.amount_idr), day: row.day });
    if (data.length < pageSize) return entries;
  }
}

export function summarizeCash(entries: CashEntry[] | null, days: string[], monthStart: string) {
  if (entries === null) return { month: null, daily: new Map<string, number>() };
  const daily = new Map(days.map((day) => [day, 0]));
  let month = 0;
  for (const entry of entries) {
    if (entry.day >= monthStart) month += entry.amount;
    const previous = daily.get(entry.day);
    if (previous !== undefined) daily.set(entry.day, previous + entry.amount);
  }
  return { month, daily };
}
