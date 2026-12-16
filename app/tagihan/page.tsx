import Link from "next/link";
import { FileText } from "lucide-react";
import { OwnerShell } from "@/components/owner-shell";
import { EmptyState } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { PaymentReview } from "@/components/payment-review";
import { InvoiceList, InvoiceTabs, invoiceTabs } from "@/components/invoice-list";
import { getOwnerContext, sb } from "@/lib/supabase";
import { listOpenInvoices, displayFor } from "@/lib/data";
import { verifyPaymentAction } from "@/app/actions";
import { formatTanggal, invoiceBalance, todayISO } from "@/lib/constants";

export const dynamic = "force-dynamic";

type LeaseRow = { tenant: { name: string } | null; room: { name: string } | null };
type PendingRow = {
  id: string; amount_idr: number; paid_on: string; method: string; proof_path: string | null;
  invoice: { id: string; number: string; lease: LeaseRow | null };
};
type InvoiceRow = { id: string; number: string; due_date: string; total_idr: number; lease: LeaseRow | null };

export default async function TagihanPage({ searchParams }: { searchParams: Promise<{ lihat?: string; halaman?: string }> }) {
  const ctx = await getOwnerContext();
  const client = await sb();
  if (!client || !ctx?.org) return <OwnerShell title="Tagihan">{null}</OwnerShell>;

  const params = await searchParams;
  const view = invoiceTabs.find((tab) => tab.value === params.lihat)?.value ?? "";
  const page = /^\d{1,5}$/.test(params.halaman ?? "") ? Math.max(1, Number(params.halaman)) : 1;
  const pageSize = 40;
  const orgId = ctx.org.orgId;
  const today = todayISO();
  const owner = ctx.org.role === "owner";
  const pendingQuery = client.from("payments")
    .select("id, amount_idr, paid_on, method, proof_path, invoice:invoices!inner(id, number, property:properties!inner(org_id), lease:leases(tenant:tenants(name), room:rooms(name)))", { count: "exact", head: view !== "bukti" })
    .eq("status", "pending")
    .eq("invoice.property.org_id", orgId);
  if (view === "bukti") pendingQuery.order("created_at", { ascending: false }).range((page - 1) * pageSize, page * pageSize - 1);
  const [open, pending, other] = await Promise.all([
    view === "" ? listOpenInvoices(client, orgId) : [],
    pendingQuery,
    ["draft", "lunas"].includes(view) ? client.from("invoices")
      .select("id, number, due_date, total_idr, property:properties!inner(org_id), lease:leases(tenant:tenants(name), room:rooms(name))", { count: "exact" })
      .eq("property.org_id", orgId).eq("status", view === "draft" ? "draft" : "paid")
      .order("due_date", { ascending: view === "draft" }).order("id")
      .range((page - 1) * pageSize, page * pageSize - 1) : null,
  ]);

  const pendingRows = (pending.data ?? []) as unknown as PendingRow[];
  const proofUrls = new Map<string, string>();
  if (pendingRows.some((row) => row.proof_path)) {
    const paths = [...new Set(pendingRows.flatMap((row) => row.proof_path ? [row.proof_path] : []))];
    const { data } = await client.storage.from("private-files").createSignedUrls(paths, 600);
    for (const proof of data ?? []) if (proof.path && proof.signedUrl) proofUrls.set(proof.path, proof.signedUrl);
  }
  const invoices = (other?.data ?? []) as unknown as InvoiceRow[];
  const rows = view === "" ? open.map((row) => ({
    id: row.invoice_id, title: row.tenant_name,
    detail: `Kamar ${row.room_name} · ${row.number} · ${formatTanggal(row.due_date)}`,
    amount: invoiceBalance(row), href: `/tagihan/${row.invoice_id}`, ...displayFor(row, today),
  })) : invoices.map((row) => ({
    id: row.id, title: row.lease?.tenant?.name || row.number,
    detail: `Kamar ${row.lease?.room?.name ?? "—"} · ${row.number} · ${formatTanggal(row.due_date)}`,
    amount: row.total_idr, href: `/tagihan/${row.id}`,
    label: view === "draft" ? "Menunggu meteran" : "Lunas",
    tone: view === "draft" ? "draft" as const : "paid" as const,
  }));
  const total = view === "bukti" ? pending.count : other?.count;
  const failed = view === "bukti" ? pending.error : other?.error;

  return (
    <OwnerShell title="Tagihan" description="Periksa bukti bayar, pantau tagihan berjalan, dan buka riwayat pelunasan.">
      <InvoiceTabs view={view} path="/tagihan" pending={pending.count ?? 0} />
      <div className="filter-view" key={`${view}-${page}`}>
        {failed ? <EmptyState title="Tagihan belum dapat dimuat" description="Muat ulang halaman untuk mencoba lagi." /> : view === "bukti" ? (
          pendingRows.length ? <div className="card proof-queue">
            {pendingRows.map((item) => <ProofCard key={item.id} item={item} owner={owner} proofUrl={proofUrls.get(item.proof_path || "")} />)}
          </div> : <EmptyState title="Tidak ada bukti menunggu" description="Bukti yang dikirim dari portal penghuni akan muncul di sini." />
        ) : rows.length ? <InvoiceList rows={rows} /> : (
          <EmptyState title={view === "lunas" ? "Belum ada tagihan lunas" : view === "draft" ? "Tidak ada draf" : "Tidak ada tagihan terbuka"}
            description={page > 1 ? "Kembali ke halaman sebelumnya untuk melihat tagihan." : "Tagihan baru muncul mengikuti jadwal kontrak dan aturan tempat kos."} />
        )}
        {view && (page > 1 || page * pageSize < (total ?? 0)) && <nav aria-label="Halaman tagihan" className="mt-4 flex flex-wrap items-center gap-2">
          {page > 1 && <Link className="btn btn-ghost" href={`?lihat=${view}&halaman=${page - 1}`}>Sebelumnya</Link>}
          <span className="text-sm text-ink-muted">Halaman {page}</span>
          {page * pageSize < (total ?? 0) && <Link className="btn btn-ghost" href={`?lihat=${view}&halaman=${page + 1}`}>Berikutnya</Link>}
        </nav>}
      </div>
    </OwnerShell>
  );
}

function ProofCard({ item, proofUrl, owner }: { item: PendingRow; proofUrl?: string; owner: boolean }) {
  const method = item.method === "transfer" ? "Transfer" : item.method === "qris" ? "QRIS" : "Tunai";
  return (
    <PaymentReview id={item.id} title={item.invoice.lease?.tenant?.name ?? item.invoice.number}
      detail={`Kamar ${item.invoice.lease?.room?.name ?? "—"} · ${method} · ${formatTanggal(item.paid_on)}`}
      amount={item.amount_idr}>
      <Link className="text-action" href={`/tagihan/${item.invoice.id}`}>Tagihan {item.invoice.number}</Link>
      {proofUrl ? <a href={proofUrl} target="_blank" rel="noreferrer" className="btn btn-ghost w-full"><FileText size={17} aria-hidden /> Buka bukti bayar</a> :
        <p className="text-sm text-ink-muted">{item.proof_path ? "Bukti belum bisa dibuka. Muat ulang halaman." : "Tidak ada lampiran bukti."}</p>}
      {owner && (!item.proof_path || proofUrl) && <>
        <ActionForm action={verifyPaymentAction} successMessage="Pembayaran terverifikasi. Kwitansi tersedia.">
          <input type="hidden" name="payment_id" value={item.id} />
          <input type="hidden" name="decision" value="verify" />
          <SubmitButton className="btn btn-primary w-full">Verifikasi pembayaran</SubmitButton>
        </ActionForm>
        <details className="rounded-xl border border-border p-3">
          <summary className="cursor-pointer text-sm font-bold text-late">Tolak bukti</summary>
          <ActionForm action={verifyPaymentAction} successMessage="Bukti ditolak. Penghuni dapat melihat alasannya." className="mt-3 space-y-2">
            <input type="hidden" name="payment_id" value={item.id} />
            <input type="hidden" name="decision" value="reject" />
            <label className="label text-sm" htmlFor={`reason-${item.id}`}>Alasan penolakan</label>
            <textarea id={`reason-${item.id}`} name="reject_reason" className="input" required rows={2} />
            <SubmitButton className="btn btn-danger w-full">Kirim penolakan</SubmitButton>
          </ActionForm>
        </details>
      </>}
    </PaymentReview>
  );
}
