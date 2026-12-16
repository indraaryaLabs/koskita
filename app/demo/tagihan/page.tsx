import Link from "next/link";
import { PaymentReview } from "@/components/payment-review";
import { WorkspaceShell } from "@/components/owner-shell";
import { InvoiceList, InvoiceTabs, invoiceTabs, type InvoiceListRow } from "@/components/invoice-list";
import { makeAttentionRow } from "@/components/dashboard";
import { formatTanggal } from "@/lib/constants";
import { demoDate, demoInvoices } from "../sample";

export default async function DemoTagihan({ searchParams }: { searchParams: Promise<{ lihat?: string }> }) {
  const { lihat } = await searchParams;
  const view = invoiceTabs.find((tab) => tab.value === lihat)?.value ?? "";
  const openRows = demoInvoices.map((inv) => {
    const row = makeAttentionRow(inv, demoDate);
    return { id: row.id, title: row.tenant, detail: `Kamar ${row.room} · ${formatTanggal(row.due)}`, amount: row.balance, label: row.label, tone: row.tone };
  });
  const samples: Record<string, InvoiceListRow[]> = {
    "": openRows,
    bukti: [
      { id: "b1", title: "Alyssa Putri", detail: "Kamar 101 · Transfer · 16 Des 2026", amount: 1_250_000, label: "Menunggu verifikasi", tone: "due" },
      { id: "b2", title: "Nadia Maharani", detail: "Kamar 103 · Transfer · 16 Des 2026", amount: 700_000, label: "Menunggu verifikasi", tone: "due" },
    ],
    draft: [{ id: "d1", title: "Kayla Ramadhani", detail: "Kamar 201 · 19 Des 2026", amount: 1_500_000, label: "Menunggu meteran", tone: "draft" }],
    lunas: [{ id: "l1", title: "Sari Amalia", detail: "Kamar 105 · 15 Des 2026", amount: 1_200_000, label: "Lunas", tone: "paid" }],
  };
  return (
    <WorkspaceShell demo workspace="Kos Taman Sore" title="Tagihan" description="Pilih tab untuk melihat status dan contoh bukti pembayaran.">
      <InvoiceTabs path="/demo/tagihan" view={view} pending={2} />
      <div className="filter-view" key={view}>
        {view === "bukti" ? (
          <div className="card proof-queue">
            {samples.bukti.map((item, index) => (
              <PaymentReview key={item.id} title={item.title} detail={item.detail} amount={item.amount}>
                <p className="text-sm text-ink-muted">Menunggu verifikasi. Lampiran bukti tersedia pada tagihan sungguhan.</p>
                <Link className="text-action" href={`/demo/tagihan#tagihan-${index === 0 ? "1" : "3"}`}>Lihat tagihan terkait</Link>
              </PaymentReview>
            ))}
          </div>
        ) : <InvoiceList rows={samples[view]} />}
      </div>
    </WorkspaceShell>
  );
}
