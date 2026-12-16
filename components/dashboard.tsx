import Link from "next/link";
import { ArrowRight, ChevronDown, ChevronRight, CircleCheck, Clock3, MessageCircle } from "lucide-react";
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

const monthFormat = new Intl.DateTimeFormat("id-ID", { month: "long", timeZone: "UTC" });
const dayFormat = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });

export type ReviewRow = { id: string; tenant: string; room: string; amount: number };

function CashChart({ days, caretaker }: { days: CashDay[] | null; caretaker: boolean }) {
  if (!days) return <p className="cash-chart-state">Arus kas belum dapat dimuat.</p>;
  const ceiling = Math.max(0, ...days.map((day) => Math.max(day.income, day.expense)));
  if (ceiling === 0) return <p className="cash-chart-state">Belum ada arus kas tercatat dalam 7 hari terakhir.</p>;

  return (
    <div className="cash-chart">
      <ul className="cash-bars" aria-hidden="true">
        {days.map(({ day, income, expense }, index) => (
          <li key={day} style={{ "--bar-delay": `${index * 28}ms` } as React.CSSProperties}>
            <div>
              <span className="cash-bar cash-in" style={{ height: `${income / ceiling * 100}%` }} />
              {!caretaker && <span className="cash-bar cash-out" style={{ height: `${expense / ceiling * 100}%` }} />}
            </div>
            <span>{Number(day.slice(-2))}</span>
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
  today, monthIncome, monthExpense, cashDays, openBalance, reviewRows, pendingCount,
  rows, lateCount, upcomingCount, invoiceHref = "/tagihan", preview = false, caretaker = false,
}: {
  today: string;
  monthIncome: number | null;
  monthExpense: number | null;
  cashDays: CashDay[] | null;
  openBalance: number;
  reviewRows: ReviewRow[];
  pendingCount: number | null;
  rows: AttentionRow[];
  lateCount: number;
  upcomingCount: number;
  invoiceHref?: string;
  preview?: boolean;
  caretaker?: boolean;
}) {
  const reviewHref = `${invoiceHref}?lihat=bukti`;
  const net = monthIncome === null || monthExpense === null ? null : monthIncome - monthExpense;
  return (
    <div className="dashboard">
      <section className="cash-panel card" aria-labelledby="cash-title">
        <div className="cash-summary">
          <h2 id="cash-title">Penerimaan <time dateTime={today.slice(0, 7)}>{monthFormat.format(new Date(today))}</time></h2>
          <p className="cash-figure money">{monthIncome === null ? "—" : formatRupiah(monthIncome)}</p>
          {!caretaker && <dl className="cash-totals">
            <div><dt>Pengeluaran tercatat</dt><dd className="money">{monthExpense === null ? "—" : formatRupiah(monthExpense)}</dd></div>
            <div><dt>Arus kas bersih</dt><dd className="money">{net === null ? "—" : formatRupiah(net)}</dd></div>
          </dl>}
          {monthIncome !== null && monthIncome > 0 && <StatusBadge label="Penerimaan terverifikasi" tone="paid" />}
        </div>
        <div className="cash-chart-panel">
          <div className="cash-chart-heading"><h3>{caretaker ? "Penerimaan 7 hari" : "Arus kas · 7 hari"}</h3><p><span className="cash-in" /> Masuk {!caretaker && <><span className="cash-out" /> Keluar</>}</p></div>
          <CashChart days={cashDays} caretaker={caretaker} />
        </div>
      </section>

      <section className="attention-card card" aria-labelledby="attention-title">
        <div className="attention-header">
          <div><h2 id="attention-title">Daftar tagihan</h2><p>Sisa tagihan berjalan <strong className="money">{formatRupiah(openBalance)}</strong></p></div>
          <Link href={invoiceHref} className="text-action">Lihat semua <ArrowRight size={16} aria-hidden /></Link>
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
                    <Link className="icon-button" href={preview ? `${invoiceHref}#tagihan-${row.id}` : `${invoiceHref}/${row.id}`} aria-label={`Rincian tagihan ${row.tenant}`}><ChevronRight size={17} aria-hidden /></Link>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : <p className="attention-empty"><CircleCheck size={19} aria-hidden /> Tidak ada tagihan berjalan.</p>}
      </section>

      <div className="dashboard-side">
        <section className="card" aria-labelledby="review-title">
          <header className="dashboard-panel-heading">
            <div><h2 id="review-title">Pembayaran perlu diperiksa</h2><p>{pendingCount === null ? "Antrean belum dapat dimuat" : `${pendingCount} pembayaran menunggu verifikasi`}</p></div>
            <Link className="text-action" href={reviewHref}>Lihat antrean <ChevronRight size={15} aria-hidden /></Link>
          </header>
          {reviewRows.length > 0 && <ul className="review-list">
            {reviewRows.map((row) => <li key={row.id}>
              <Link href={`${reviewHref}#bukti-${row.id}`}>
                <div><strong>{row.tenant}</strong><p>Kamar {row.room}</p></div>
                <strong className="money">{formatRupiah(row.amount)}</strong>
                <ChevronRight size={15} aria-hidden />
              </Link>
            </li>)}
          </ul>}
        </section>
        <section className="card" aria-labelledby="reminder-title">
          <header className="dashboard-panel-heading">
            <div><h2 id="reminder-title">Pengingat WhatsApp</h2><p>Tindak lanjut tagihan berjalan</p></div>
          </header>
          <dl className="reminder-overview">
            <div><dt><Clock3 size={15} aria-hidden /> Jatuh tempo dalam 3 hari</dt><dd className="money">{upcomingCount}</dd></div>
            <div><dt><MessageCircle size={15} aria-hidden /> Terlambat</dt><dd className="money">{lateCount}</dd></div>
          </dl>
          {!preview && <p className="reminder-note">Buka WhatsApp dari baris tagihan untuk mengirim pengingat.</p>}
        </section>
      </div>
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
