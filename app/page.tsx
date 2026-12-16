import Link from "next/link";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { UserRoundPlus } from "lucide-react";
import { OwnerShell } from "@/components/owner-shell";
import { Dashboard, makeAttentionRow, roomStates } from "@/components/dashboard";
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
  const [rows, pending, rooms, property, income] = await Promise.all([
    listOpenInvoices(client, orgId),
    client.from("payments").select("id, invoice:invoices!inner(property:properties!inner(org_id))", { count: "exact", head: true }).eq("invoice.property.org_id", orgId).eq("status", "pending"),
    listRoomOverview(client, today, orgId),
    getPrimaryProperty(client, orgId),
    client.from("payments").select("amount_idr, invoice:invoices!inner(property:properties!inner(org_id))").eq("invoice.property.org_id", orgId).eq("status", "verified").gte("paid_on", `${today.slice(0, 7)}-01`).lte("paid_on", today),
  ]);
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
    <OwnerShell title="Ringkasan" description={formatTanggal(today)} action={<Link href="/penghuni#tambah-penghuni" className="btn btn-primary"><UserRoundPlus size={18} aria-hidden /> Tambah penghuni</Link>}>
      <Dashboard today={today} monthIncome={(income.data ?? []).reduce((sum, p) => sum + Number(p.amount_idr), 0)}
        openBalance={rows.reduce((sum, row) => sum + invoiceBalance(row), 0)} pendingCount={pending.count ?? 0}
        occupied={rooms.filter((room) => room.status === "terisi").length} totalRooms={rooms.length} roomsByState={roomStates(rooms)}
        rows={attention} caretaker={ctx.org.role === "caretaker"} />
    </OwnerShell>
  );
}
