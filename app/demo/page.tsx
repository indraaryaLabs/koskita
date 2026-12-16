import Link from "next/link";
import { ReceiptText } from "lucide-react";
import { Dashboard, makeAttentionRow } from "@/components/dashboard";
import { WorkspaceShell } from "@/components/owner-shell";
import { invoiceBalance } from "@/lib/constants";
import { recentDays } from "@/lib/cash-ledger";
import { demoDate, demoInvoices, demoProofs } from "./sample";

export default function Demo() {
  const dailyIncome = [1_250_000, 2_400_000, 0, 750_000, 1_500_000, 2_400_000, 0];
  const dailyExpense = [125_000, 0, 430_000, 160_000, 0, 845_000, 215_000];
  const cashDays = recentDays(demoDate).map((day, index) => ({ day, income: dailyIncome[index], expense: dailyExpense[index] }));
  return (
    <WorkspaceShell demo workspace="Kos Taman Sore" title="Buku kas" date={demoDate} description="Penerimaan, pengeluaran, dan pembayaran yang perlu dicocokkan."
      action={<Link className="btn btn-primary" href="/demo/tagihan"><ReceiptText size={16} aria-hidden /> Lihat tagihan</Link>}>
      <Dashboard preview today={demoDate} monthIncome={13_350_000} monthExpense={2_840_000} cashDays={cashDays}
        openBalance={demoInvoices.reduce((sum, row) => sum + invoiceBalance(row), 0)}
        pendingCount={demoProofs.length} reviewRows={demoProofs} lateCount={1} upcomingCount={3}
        rows={demoInvoices.map((row) => makeAttentionRow(row, demoDate))} invoiceHref="/demo/tagihan" />
    </WorkspaceShell>
  );
}
