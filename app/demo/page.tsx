import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Dashboard, makeAttentionRow, roomStates } from "@/components/dashboard";
import { WorkspaceShell } from "@/components/owner-shell";
import { formatTanggal, invoiceBalance } from "@/lib/constants";
import { recentDays } from "@/lib/cash-ledger";
import { demoDate, demoInvoices, demoRooms } from "./sample";

export default function Demo() {
  const dailyIncome = [1_250_000, 2_400_000, 0, 750_000, 1_500_000, 2_400_000, 0];
  const dailyExpense = [125_000, 0, 430_000, 160_000, 0, 845_000, 215_000];
  const cashDays = recentDays(demoDate).map((day, index) => ({ day, income: dailyIncome[index], expense: dailyExpense[index] }));
  return (
    <WorkspaceShell demo workspace="Kos Taman Sore" title="Buku kas" description={formatTanggal(demoDate)}
      action={<Link className="btn btn-primary" href="/demo/tagihan">Buka tagihan <ArrowUpRight size={17} aria-hidden /></Link>}>
      <Dashboard preview today={demoDate} monthIncome={13_350_000} monthExpense={2_840_000} cashDays={cashDays}
        openBalance={demoInvoices.reduce((sum, row) => sum + invoiceBalance(row), 0)}
        pendingCount={2} occupied={12} totalRooms={demoRooms.length} roomsByState={roomStates(demoRooms)}
        rows={demoInvoices.map((row) => makeAttentionRow(row, demoDate))} invoiceHref="/demo/tagihan" roomHref="/demo/kamar" />
    </WorkspaceShell>
  );
}
