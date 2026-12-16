import Link from "next/link";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { ReceiptText } from "lucide-react";
import { OwnerShell } from "@/components/owner-shell";
import { Dashboard, makeAttentionRow } from "@/components/dashboard";
import { loadCashEntries, recentDays, summarizeCash } from "@/lib/cash-ledger";
import { Landing } from "@/components/landing";
import { missingEnv, sb, getOwnerContext } from "@/lib/supabase";
import { listOpenInvoices, getPrimaryProperty, groupForToday, buildWaLink, fillTemplate, DEFAULT_TEMPLATES } from "@/lib/data";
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
  const [rows, pending, property, payments, expenses] = await Promise.all([
    listOpenInvoices(client, orgId),
    client.from("payments")
      .select("id, amount_idr, invoice:invoices!inner(number, property:properties!inner(org_id), lease:leases(tenant:tenants(name), room:rooms(name)))", { count: "exact" })
      .eq("invoice.property.org_id", orgId).eq("status", "pending")
      .order("created_at", { ascending: false }).order("id").limit(3),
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
  const priorities = [...late, ...dueToday, ...dueSoon];
  const prioritizedIds = new Set(priorities.map((invoice) => invoice.invoice_id));
  const attention = [...priorities, ...rows.filter((invoice) => !prioritizedIds.has(invoice.invoice_id))].slice(0, 8).map((invoice) => {
    const row = makeAttentionRow(invoice, today);
    if (!prioritizedIds.has(invoice.invoice_id) || !baseUrl || !invoice.tenant_phone || !invoice.tenant_token) return row;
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

  type ReviewPayment = { id: string; amount_idr: number; invoice: {
    number: string; lease: { tenant: { name: string } | null; room: { name: string } | null } | null;
  } };
  const reviewRows = ((pending.data ?? []) as unknown as ReviewPayment[]).map((payment) => ({
    id: payment.id,
    tenant: payment.invoice.lease?.tenant?.name ?? payment.invoice.number,
    room: payment.invoice.lease?.room?.name ?? "—",
    amount: Number(payment.amount_idr),
  }));

  return (
    <OwnerShell title="Buku kas" date={today}
      description={caretaker ? "Penerimaan dan pembayaran yang perlu diperiksa." : "Penerimaan, pengeluaran, dan pembayaran yang perlu dicocokkan."}
      action={<Link href="/tagihan" className="btn btn-primary"><ReceiptText size={16} aria-hidden /> Lihat tagihan</Link>}>
      <Dashboard today={today} monthIncome={income.month} monthExpense={expense.month} cashDays={cashDays}
        openBalance={rows.reduce((sum, row) => sum + invoiceBalance(row), 0)} pendingCount={pending.count}
        reviewRows={reviewRows} lateCount={late.length} upcomingCount={dueToday.length + dueSoon.length} rows={attention} caretaker={caretaker} />
    </OwnerShell>
  );
}
