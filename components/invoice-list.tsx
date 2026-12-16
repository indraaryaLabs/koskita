import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { StatusBadge } from "@/components/ui";
import { formatRupiah } from "@/lib/constants";

export type InvoiceListRow = {
  id: string;
  title: string;
  detail: string;
  amount: number;
  label: string;
  tone: "paid" | "due" | "late" | "draft" | "vacant";
  href?: string;
};

export function InvoiceList({ rows }: { rows: InvoiceListRow[] }) {
  return (
    <div className="card invoice-list overflow-hidden">
      <div className="invoice-columns" aria-hidden="true"><span>Penghuni dan tagihan</span><span>Nominal dan status</span></div>
      {rows.map(({ id, title, detail, amount, label, tone, href }) => {
        const content = <>
          <div><strong>{title}</strong><p>{detail}</p></div>
          <div className="invoice-amount money"><strong>{formatRupiah(amount)}</strong><StatusBadge label={label} tone={tone} /></div>
          <ArrowUpRight size={17} className={href ? "text-primary" : "invisible"} aria-hidden />
        </>;
        return href ? <Link className="invoice-row" id={`tagihan-${id}`} href={href} key={id}>{content}</Link> : <div className="invoice-row" id={`tagihan-${id}`} key={id}>{content}</div>;
      })}
    </div>
  );
}

export const invoiceTabs = [
  { value: "", label: "Belum lunas" },
  { value: "bukti", label: "Bukti bayar" },
  { value: "draft", label: "Draf" },
  { value: "lunas", label: "Lunas" },
];

export function InvoiceTabs({ view, path, pending }: { view: string; path: string; pending: number }) {
  return (
    <nav className="invoice-tabs" aria-label="Filter tagihan">
      {invoiceTabs.map(({ value, label }) => (
        <Link key={value} href={value ? `${path}?lihat=${value}` : path} aria-current={view === value ? "page" : undefined}>
          {label}{value === "bukti" && pending > 0 && <span>{pending}</span>}
        </Link>
      ))}
    </nav>
  );
}
