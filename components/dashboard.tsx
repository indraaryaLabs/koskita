import Link from "next/link";
import { ArrowRight, ArrowUpRight, CalendarDays, CircleCheck, DoorOpen, MessageCircle, ReceiptText, Wallet } from "lucide-react";
import { StatusBadge } from "@/components/ui";
import { RemindButton } from "@/components/remind-button";
import { formatRupiah, formatTanggal, invoiceBalance } from "@/lib/constants";

export type AttentionRow = {
  id: string;
  tenant: string;
  room: string;
  due: string;
  balance: number;
  label: string;
  tone: "due" | "late";
  reminder?: { url: string; template: string };
};

export function Dashboard({
  today, monthIncome, openBalance, pendingCount, occupied, totalRooms,
  roomsByState, rows, invoiceHref = "/tagihan", roomHref = "/kamar", preview = false, caretaker = false,
}: {
  today: string;
  monthIncome: number;
  openBalance: number;
  pendingCount: number;
  occupied: number;
  totalRooms: number;
  roomsByState: { name: string; count: number; color: string }[];
  rows: AttentionRow[];
  invoiceHref?: string;
  roomHref?: string;
  preview?: boolean;
  caretaker?: boolean;
}) {
  const occupancy = totalRooms ? Math.round(occupied / totalRooms * 100) : 0;
  return (
    <div className="dashboard">
      <div className="dashboard-main">
        <section className="revenue-card" aria-label="Ringkasan penerimaan">
          <div className="revenue-title"><Wallet size={18} aria-hidden /> Penerimaan bulan ini</div>
          <strong>{formatRupiah(monthIncome)}</strong>
          <div className="revenue-footer">
            <span><CalendarDays size={16} aria-hidden /> {new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(today))}</span>
            <Link href={preview || caretaker ? invoiceHref : "/laporan"}>{preview || caretaker ? "Lihat tagihan" : "Lihat laporan"} <ArrowUpRight size={16} aria-hidden /></Link>
          </div>
        </section>
        <section className="balance-grid" aria-label="Status tagihan">
          <Link className="metric-card card" href={invoiceHref}>
            <div className="metric-top"><span className="metric-icon"><ReceiptText size={18} aria-hidden /></span><ArrowUpRight size={17} aria-hidden /></div>
            <p>Sisa tagihan</p><strong>{formatRupiah(openBalance)}</strong>
          </Link>
          <Link className="metric-card card" href={`${invoiceHref}?lihat=bukti`}>
            <div className="metric-top"><span className="metric-icon amber"><Wallet size={18} aria-hidden /></span><ArrowUpRight size={17} aria-hidden /></div>
            <p>Bukti menunggu</p><strong>{pendingCount} <small>bukti</small></strong>
          </Link>
        </section>
      </div>
      <section className="occupancy-card card" aria-labelledby="occupancy-title">
        <div className="module-heading"><span className="metric-icon"><DoorOpen size={18} aria-hidden /></span><h2 id="occupancy-title">Status kamar</h2></div>
        <div className="occupancy-data"><strong>{occupancy}%</strong><span>{occupied} dari {totalRooms} kamar terisi</span></div>
        <div className="occupancy-bar" aria-hidden="true">
          {roomsByState.map((item) => item.count > 0 && <span key={item.name} style={{ flexGrow: item.count, background: item.color }} />)}
        </div>
        <ul className="occupancy-legend">
          {roomsByState.map((item) => <li key={item.name}><span style={{ background: item.color }} />{item.name}<strong>{item.count}</strong></li>)}
        </ul>
        <Link className="occupancy-link" href={roomHref}>Lihat semua kamar <ArrowRight size={17} aria-hidden /></Link>
      </section>
      <section className="attention-card card" aria-labelledby="attention-title">
        <div className="attention-header">
          <div><h2 id="attention-title">Perlu ditindaklanjuti</h2><p>Tagihan terlambat atau jatuh tempo dalam 3 hari.</p></div>
          <Link href={invoiceHref} className="btn btn-ghost">Semua tagihan <ArrowRight size={17} aria-hidden /></Link>
        </div>
        {rows.length ? (
          <ul className="attention-list">
            {rows.map((row) => (
              <li key={row.id}>
                <span className="tenant-avatar" aria-hidden>{row.tenant.split(" ").slice(0, 2).map((part) => part[0]).join("")}</span>
                <div className="attention-person"><strong>{row.tenant}</strong><span>Kamar {row.room} · {formatTanggal(row.due)}</span></div>
                <StatusBadge label={row.label} tone={row.tone} />
                <strong className="attention-money">{formatRupiah(row.balance)}</strong>
                <div className="attention-actions">
                  {row.reminder && !preview && <RemindButton waUrl={row.reminder.url} invoiceId={row.id} template={row.reminder.template} className="icon-button" ><MessageCircle size={18} aria-hidden /><span className="sr-only">Ingatkan {row.tenant} via WhatsApp</span></RemindButton>}
                  <Link className="icon-button" href={preview ? `${invoiceHref}#tagihan-${row.id}` : `${invoiceHref}/${row.id}`} aria-label={`Rincian tagihan ${row.tenant}`}><ArrowUpRight size={18} aria-hidden /></Link>
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="attention-empty"><CircleCheck size={20} aria-hidden /> Tidak ada tagihan yang perlu ditindaklanjuti hari ini.</p>}
      </section>
    </div>
  );
}

export function makeAttentionRow(row: { invoice_id: string; tenant_name: string; room_name: string; due_date: string; total_idr: number; paid_idr: number }, today: string): AttentionRow {
  const difference = Math.round((Date.parse(row.due_date) - Date.parse(today)) / 86_400_000);
  return {
    id: row.invoice_id,
    tenant: row.tenant_name,
    room: row.room_name,
    due: row.due_date,
    balance: invoiceBalance(row),
    tone: difference < 0 ? "late" : "due",
    label: difference < 0 ? `Telat ${-difference} hari` : difference === 0 ? "Hari ini" : `${difference} hari lagi`,
  };
}

export function roomStates(rooms: { status: string }[]) {
  return [
    { status: "terisi", name: "Terisi", color: "#537465" },
    { status: "kosong", name: "Kosong", color: "#d6decb" },
    { status: "dipesan", name: "Dipesan", color: "#ddba66" },
    { status: "perbaikan", name: "Perbaikan", color: "#b77c69" },
  ].map(({ status, name, color }) => ({ name, color, count: rooms.filter((room) => room.status === status).length }));
}
