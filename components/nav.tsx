"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, DoorOpen, ReceiptText, ChartNoAxesCombined, Menu, UsersRound, Wrench, Wallet, Settings2, LogOut, Layers3, ChevronRight, CircleHelp } from "lucide-react";
import { Brand } from "@/components/brand";

const items = [
  { href: "/", label: "Ringkasan", icon: LayoutGrid },
  { href: "/kamar", label: "Kamar", icon: DoorOpen },
  { href: "/penghuni", label: "Penghuni", icon: UsersRound },
  { href: "/tagihan", label: "Tagihan", icon: ReceiptText },
  { href: "/laporan", label: "Laporan", icon: ChartNoAxesCombined },
];

const options = [
  { href: "/kerusakan", label: "Perbaikan", icon: Wrench },
  { href: "/pengeluaran", label: "Pengeluaran", icon: Wallet },
  { href: "/pengaturan", label: "Pengaturan", icon: Settings2 },
];

const mobileItems = [items[0], items[1], items[2], items[3], { href: "/lainnya", label: "Lainnya", icon: Menu }];

function isActive(path: string, href: string) {
  return path === href || (href !== "/" && path.startsWith(`${href}/`));
}

export function BottomNav({ demo }: { demo?: boolean }) {
  const path = usePathname();
  const inMore = [...options, items[4], { href: "/checkout" }, { href: "/paket" }].some(({ href }) => isActive(path, href));
  const demoItems = [
    { href: "/demo", label: "Ringkasan", icon: LayoutGrid },
    { href: "/demo/kamar", label: "Kamar", icon: DoorOpen },
    { href: "/demo/tagihan", label: "Tagihan", icon: ReceiptText },
  ];
  return (
    <nav aria-label="Menu utama" className="mobile-nav" style={demo ? { gridTemplateColumns: "repeat(3, 1fr)" } : undefined}>
      {(demo ? demoItems : mobileItems).map(({ href, label, icon: Icon }) => {
        const active = demo ? path === href : isActive(path, href) || (href === "/lainnya" && inMore);
        return <Link key={href} href={href} aria-current={active ? "page" : undefined}><Icon size={20} aria-hidden /><span>{label}</span></Link>;
      })}
    </nav>
  );
}

export function SideNav({ workspace, email, demo, caretaker }: { workspace?: string; email?: string; demo?: boolean; caretaker?: boolean }) {
  const path = usePathname();
  function navItem({ href, label, icon: Icon }: (typeof items)[number]) {
    const active = demo ? path === href : isActive(path, href);
    return <Link key={href} href={href} aria-current={active ? "page" : undefined}><Icon size={19} aria-hidden /><span>{label}</span>{active && <ChevronRight className="nav-chevron" size={16} aria-hidden />}</Link>;
  }

  return (
    <aside className="side-nav">
      <Brand />
      <div className="workspace-identity">
        <span className="workspace-symbol"><Layers3 size={17} aria-hidden /></span>
        <div><strong>{workspace || "KosKita"}</strong><small>{demo ? "Data contoh" : caretaker ? "Akun pengelola" : "Ruang kerja"}</small></div>
      </div>
      <nav aria-label="Menu utama" className="side-links">
        <p>Operasional</p>
        {demo
          ? [{ ...items[0], href: "/demo" }, { ...items[1], href: "/demo/kamar" }, { ...items[3], href: "/demo/tagihan" }].map(navItem)
          : items.filter(({ href }) => !caretaker || href !== "/laporan").map(navItem)}
        {!demo && <><p>Manajemen</p>{options.filter(({ href }) => !caretaker || href === "/kerusakan").map(navItem)}{navItem({ href: "/lainnya", label: "Menu lainnya", icon: Menu })}</>}
      </nav>
      <div className="side-account">
        {demo ? <Link href="/login?mode=daftar" className="btn btn-primary">Buat akun <ChevronRight size={16} aria-hidden /></Link> : email ? (
          <>
            <span className="account-avatar" aria-hidden>{email[0]?.toUpperCase()}</span>
            <span className="account-email">{email}</span>
            <form action="/signout" method="post"><button className="icon-button" aria-label="Keluar" title="Keluar"><LogOut size={17} aria-hidden /></button></form>
          </>
        ) : <Link href="/login" className="btn btn-ghost"><CircleHelp size={17} aria-hidden /> Masuk</Link>}
      </div>
    </aside>
  );
}
