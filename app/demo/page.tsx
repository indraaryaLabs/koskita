import Link from "next/link";
import { DoorOpen } from "lucide-react";
import { Dashboard, makeAttentionRow, roomStates } from "@/components/dashboard";
import { WorkspaceShell } from "@/components/owner-shell";
import { formatTanggal, invoiceBalance } from "@/lib/constants";
import { demoDate, demoInvoices, demoRooms } from "./sample";

export default function Demo() {
  return (
    <WorkspaceShell demo workspace="Kos Taman Sore" title="Ringkasan" description={formatTanggal(demoDate)}
      action={<Link className="btn btn-primary" href="/demo/kamar"><DoorOpen size={18} aria-hidden /> Cek kamar</Link>}>
      <Dashboard preview today={demoDate} monthIncome={13_350_000}
        openBalance={demoInvoices.reduce((sum, row) => sum + invoiceBalance(row), 0)}
        pendingCount={2} occupied={12} totalRooms={demoRooms.length} roomsByState={roomStates(demoRooms)}
        rows={demoInvoices.map((row) => makeAttentionRow(row, demoDate))} invoiceHref="/demo/tagihan" roomHref="/demo/kamar" />
    </WorkspaceShell>
  );
}
