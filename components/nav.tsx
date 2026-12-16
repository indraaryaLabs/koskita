"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, BookOpen, ChartNoAxesCombined, ChevronDown, DoorOpen, Ellipsis, LogOut, ReceiptText, UsersRound } from "lucide-react";
import { Brand } from "@/components/brand";

const ledger = { href: "/", label: "Buku kas", icon: BookOpen };
const invoices = { href: "/tagihan", label: "Tagihan", icon: ReceiptText };
const rooms = { href: "/kamar", label: "Kamar", icon: DoorOpen };
const tenants = { href: "/penghuni", label: "Penghuni", icon: UsersRound };
const more = { href: "/lainnya", label: "Lainnya", icon: Ellipsis };
const reports = { href: "/laporan", label: "Laporan", icon: ChartNoAxesCombined };
const morePaths = ["/kerusakan", "/pengeluaran", "/pengaturan", "/checkout", "/paket"];
const demoItems = [ledger, invoices, rooms].map((item) => ({ ...item, href: item.href === "/" ? "/demo" : `/demo${item.href}` }));

function isActive(path: string, href: string) {
  return path === href || (href !== "/" && href !== "/demo" && path.startsWith(`${href}/`));
}

function currentLink(path: string, href: string, onMobile = false) {
  if (isActive(path, href)) return "page";
  if (href === more.href && (onMobile ? [...morePaths, reports.href] : morePaths).some((item) => isActive(path, item))) return "location";
  return undefined;
}

export function BottomNav({ demo }: { demo?: boolean }) {
  const path = usePathname();
  return (
    <nav aria-label="Menu utama" className={`mobile-nav${demo ? " mobile-nav-demo" : ""}`}>
      {(demo ? demoItems : [ledger, invoices, rooms, tenants, more]).map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} aria-current={currentLink(path, href, true)}><Icon size={19} strokeWidth={1.8} aria-hidden /><span>{label}</span></Link>
      ))}
    </nav>
  );
}

export function WorkspaceNav({ workspace, email, demo, caretaker }: { workspace?: string; email?: string; demo?: boolean; caretaker?: boolean }) {
  const path = usePathname();
  const items = demo ? demoItems : [ledger, invoices, rooms, tenants, ...(!caretaker ? [reports] : []), more];
  return (
    <header className="workspace-bar">
      <div className="workspace-bar-inner">
        <Brand href={demo ? "/demo" : "/"} />
        <nav aria-label="Menu utama" className="workspace-nav">
          {items.map(({ href, label, icon: Icon }) => <Link key={href} href={href} aria-current={currentLink(path, href)}><Icon size={16} strokeWidth={1.8} aria-hidden />{label}</Link>)}
        </nav>
        {demo ? <Link className="demo-entry" href="/login?mode=daftar">Buat akun <ArrowUpRight size={15} aria-hidden /></Link> : email ? (
          <details className="workspace-account" key={path}>
            <summary><span>{workspace || "Akun"}</span><ChevronDown size={15} aria-hidden /></summary>
            <div className="workspace-account-menu">
              <p>{email}<small>{caretaker ? "Pengelola" : "Pemilik"}</small></p>
              <form action="/signout" method="post"><button type="submit"><LogOut size={16} aria-hidden /> Keluar</button></form>
            </div>
          </details>
        ) : <Link className="demo-entry" href="/login">Masuk <ArrowUpRight size={15} aria-hidden /></Link>}
      </div>
    </header>
  );
}
