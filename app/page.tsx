import Link from "next/link";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { ArrowUpRight } from "lucide-react";
import { OwnerShell } from "@/components/owner-shell";
import { Dashboard, makeAttentionRow, roomStates } from "@/components/dashboard";
import { loadCashEntries, recentDays, summarizeCash } from "@/lib/cash-ledger";
import { Landing } from "@/components/landing";
import { missingEnv, sb, getOwnerContext } from "@/lib/supabase";
import { listOpenInvoices, listRoomOverview, getPrimaryProperty, groupForToday, buildWaLink, fillTemplate, DEFAULT_TEMPLATES } from "@/lib/data";
import { formatRupiah, formatTanggal, invoiceBalance, todayISO } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function RingkasanPage() {
  if (missingEnv()) return <Landing />;

  const ctx = await getOwnerContext();
  if (!ctx) return <Landing />;
  if (!ctx.org) redirect("/onboarding");

  const client = await sb();
  if (!client) return <Landing />;

  const today = todayISO();
  const orgId = ctx.org.orgId;
  const caretaker = ctx.org.role === "caretaker";
  const monthStart = `${today.slice(0, 7)}-01`;
  const days = recentDays(today);
  const firstDay = days[0] < monthStart ? days[0] : monthStart;
  const [rows, pending, rooms, property, payments, expenses] = await Promise.all([
    listOpenInvoices(client, orgId),
    client.from("payments").select("id, invoice:invoices!inner(property:properties!inner(org_id))", { count: "exact", head: true }).eq("invoice.property.org_id", orgId).eq("status", "pending"),
    listRoomOverview(client, today, orgId),
    getPrimaryProperty(client, orgId),
    loadCashEntries(client, orgId, firstDay, today, "income"),
    caretaker ? null : loadCashEntries(client, orgId, firstDay, today, "expense"),
  ]);
  const income = summarizeCash(payments, days, monthStart);
  const expense = summarizeCash(expenses, days, monthStart);
  const cashDays = income.month === null || (!caretaker && expense.month === null) ? null : days.map((day) => ({
    day, income: income.daily.get(day) ?? 0, expense: expense.daily.get(day) ?? 0,
  }));
  const { late, dueToday, dueSoon } = groupForToday(rows, today);
  const req = await headers();
  const host = req.get("host");
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || (host ? `${req.get("x-forwarded-proto") === "https" ? "https" : "http"}://${host}` : "");
  const templates = property?.billing_settings?.reminder_templates as Record<string, string> | undefined;
  const attention = [...late, ...dueToday, ...dueSoon].slice(0, 8).map((invoice) => {
    const row = makeAttentionRow(invoice, today);
    if (!baseUrl || !invoice.tenant_phone || !invoice.tenant_token) return row;
    const template = invoice.due_date < today ? "tegas" : invoice.due_date === today ? "pengingat" : "ramah";
    const message = fillTemplate(templates?.[template] || DEFAULT_TEMPLATES[template], {
      nama: row.tenant,
      kos: invoice.property_name || property?.name || ctx.org?.orgName || "KosKita",
      periode: invoice.number,
      tanggal: formatTanggal(row.due),
      total: formatRupiah(row.balance),
      portal_url: `${baseUrl}/portal/${invoice.tenant_token}`,
      telat: row.label.replace("Telat ", ""),
    });
    return { ...row, reminder: { url: buildWaLink(invoice.tenant_phone, message), template } };
  });

  return (
    <OwnerShell title="Buku kas" description={formatTanggal(today)}
      action={<Link href="/tagihan" className="btn btn-primary">Buka tagihan <ArrowUpRight size={17} aria-hidden /></Link>}>
      <Dashboard today={today} monthIncome={income.month} monthExpense={expense.month} cashDays={cashDays}
        openBalance={rows.reduce((sum, row) => sum + invoiceBalance(row), 0)} pendingCount={pending.count}
        occupied={rooms.filter((room) => room.status === "terisi").length} totalRooms={rooms.length} roomsByState={roomStates(rooms)}
        rows={attention} caretaker={caretaker} />
    </OwnerShell>
  );
}
