import Link from "next/link";
import { ArrowDownLeft, ArrowRight, ArrowUpRight, ChevronDown, CircleCheck, MessageCircle } from "lucide-react";
import { StatusBadge } from "@/components/ui";
import { RemindButton } from "@/components/remind-button";
import { formatRupiah, formatTanggal, invoiceBalance } from "@/lib/constants";
import type { CashDay } from "@/lib/cash-ledger";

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

const monthFormat = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
const dayFormat = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });

function money(value: number | null) {
  return value === null ? "—" : formatRupiah(value);
}

function CashChart({ days, caretaker }: { days: CashDay[] | null; caretaker: boolean }) {
  if (!days) return <p className="cash-chart-state">Arus kas belum dapat dimuat.</p>;
  const ceiling = Math.max(0, ...days.map((day) => Math.max(day.income, day.expense)));
  if (ceiling === 0) return <p className="cash-chart-state">Belum ada arus kas tercatat dalam 7 hari terakhir.</p>;

  return (
    <div className="cash-chart">
      <div className="cash-chart-axis" aria-hidden="true"><span>{formatRupiah(ceiling)}</span><span>Rp0</span></div>
      <ul className="cash-bars" aria-hidden="true">
        {days.map(({ day, income, expense }, index) => (
          <li key={day} style={{ "--bar-delay": `${index * 28}ms` } as React.CSSProperties}>
            <div>
              <span className="cash-bar cash-in" style={{ height: `${income / ceiling * 100}%` }} />
              {!caretaker && <span className="cash-bar cash-out" style={{ height: `${expense / ceiling * 100}%` }} />}
            </div>
            <span>{dayFormat.format(new Date(day))}</span>
          </li>
        ))}
      </ul>
      <details className="cash-chart-detail">
        <summary>Rincian harian <ChevronDown size={14} aria-hidden /></summary>
        <table>
          <thead><tr><th scope="col">Tanggal</th><th scope="col">Masuk</th>{!caretaker && <th scope="col">Keluar</th>}</tr></thead>
          <tbody>{days.map(({ day, income, expense }) => <tr key={day}><th scope="row">{dayFormat.format(new Date(day))}</th><td>{formatRupiah(income)}</td>{!caretaker && <td>{formatRupiah(expense)}</td>}</tr>)}</tbody>
        </table>
      </details>
    </div>
  );
}

export function Dashboard({
  today, monthIncome, monthExpense, cashDays, openBalance, pendingCount, occupied, totalRooms,
  roomsByState, rows, invoiceHref = "/tagihan", roomHref = "/kamar", preview = false, caretaker = false,
}: {
  today: string;
  monthIncome: number | null;
  monthExpense: number | null;
  cashDays: CashDay[] | null;
  openBalance: number;
  pendingCount: number | null;
  occupied: number;
  totalRooms: number;
  roomsByState: { name: string; count: number; color: string }[];
  rows: AttentionRow[];
  invoiceHref?: string;
  roomHref?: string;
  preview?: boolean;
  caretaker?: boolean;
}) {
  const net = monthIncome === null || monthExpense === null ? null : monthIncome - monthExpense;
  return (
    <div className="dashboard">
      <section className="cash-panel card" aria-labelledby="cash-title">
        <div className="cash-panel-top">
          <div>
            <h2 id="cash-title">{caretaker ? "Pemasukan bulan ini" : "Arus kas bersih"}</h2>
            <p className="cash-figure money">{money(caretaker ? monthIncome : net)}</p>
          </div>
          <time dateTime={today.slice(0, 7)}>{monthFormat.format(new Date(today))}</time>
        </div>
        {!caretaker && <dl className="cash-totals">
          <div><dt><ArrowDownLeft size={15} className="cash-in-icon" aria-hidden /> Pemasukan</dt><dd className="money">{money(monthIncome)}</dd></div>
          <div><dt><ArrowUpRight size={15} className="cash-out-icon" aria-hidden /> Pengeluaran</dt><dd className="money">{money(monthExpense)}</dd></div>
        </dl>}
        <div className="cash-chart-heading"><h3>7 hari terakhir</h3>{!caretaker && <p><span className="cash-in" /> Masuk <span className="cash-out" /> Keluar</p>}</div>
        <CashChart days={cashDays} caretaker={caretaker} />
      </section>

      <div className="dashboard-side">
        <section className="watch-panel card" aria-labelledby="watch-title">
          <h2 id="watch-title">Perlu dicek</h2>
          <Link className="watch-row" href={`${invoiceHref}?lihat=bukti`}>
            <span>Bukti menunggu verifikasi</span><strong className={pendingCount ? "watch-pending money" : "money"}>{pendingCount ?? "—"}</strong><ArrowUpRight size={15} aria-hidden />
          </Link>
          <Link className="watch-row" href={invoiceHref}>
            <span>Sisa tagihan</span><strong className="money">{formatRupiah(openBalance)}</strong><ArrowUpRight size={15} aria-hidden />
          </Link>
        </section>
        <section className="occupancy-card card" aria-labelledby="occupancy-title">
          <h2 id="occupancy-title">Status kamar</h2>
          <div className="occupancy-data"><strong className="money">{occupied}<small> / {totalRooms}</small></strong><span>kamar terisi</span></div>
          <div className="occupancy-bar" aria-hidden="true">
            {roomsByState.map((item) => item.count > 0 && <span key={item.name} style={{ flexGrow: item.count, background: item.color }} />)}
          </div>
          <ul className="occupancy-legend">
            {roomsByState.map((item) => <li key={item.name}><span style={{ background: item.color }} />{item.name}<strong>{item.count}</strong></li>)}
          </ul>
          <Link className="text-action" href={roomHref}>Lihat kamar <ArrowRight size={16} aria-hidden /></Link>
        </section>
      </div>

      <section className="attention-card card" aria-labelledby="attention-title">
        <div className="attention-header">
          <div><h2 id="attention-title">Tagihan yang perlu ditagih</h2><p>Terlambat atau jatuh tempo dalam 3 hari.</p></div>
          <Link href={invoiceHref} className="text-action">Semua tagihan <ArrowRight size={16} aria-hidden /></Link>
        </div>
        {rows.length ? (
          <div className="ledger-table">
            <div className="attention-columns" aria-hidden="true"><span>Penghuni</span><span>Jatuh tempo</span><span>Status</span><span>Sisa tagihan</span><span /></div>
            <ul className="attention-list">
              {rows.map((row) => (
                <li key={row.id}>
                  <div className="attention-person"><strong>{row.tenant}</strong><span>Kamar {row.room}</span></div>
                  <time className="attention-due" dateTime={row.due}>{formatTanggal(row.due)}</time>
                  <StatusBadge label={row.label} tone={row.tone} />
                  <strong className="attention-money money">{formatRupiah(row.balance)}</strong>
                  <div className="attention-actions">
                    {row.reminder && !preview && <RemindButton waUrl={row.reminder.url} invoiceId={row.id} template={row.reminder.template} className="icon-button" ><MessageCircle size={17} aria-hidden /><span className="sr-only">Ingatkan {row.tenant} via WhatsApp</span></RemindButton>}
                    <Link className="icon-button" href={preview ? `${invoiceHref}#tagihan-${row.id}` : `${invoiceHref}/${row.id}`} aria-label={`Rincian tagihan ${row.tenant}`}><ArrowUpRight size={17} aria-hidden /></Link>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : <p className="attention-empty"><CircleCheck size={19} aria-hidden /> Tidak ada tagihan yang perlu ditindaklanjuti hari ini.</p>}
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
    { status: "terisi", name: "Terisi", color: "var(--cash-in)" },
    { status: "kosong", name: "Kosong", color: "var(--color-border)" },
    { status: "dipesan", name: "Dipesan", color: "var(--cash-out)" },
    { status: "perbaikan", name: "Perbaikan", color: "var(--color-late)" },
  ].map(({ status, name, color }) => ({ name, color, count: rooms.filter((room) => room.status === status).length }));
}
