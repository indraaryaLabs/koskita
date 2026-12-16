import Link from "next/link";
import { House } from "lucide-react";

export function Brand({ className = "" }: { className?: string }) {
  return (
    <Link className={`brand ${className}`} href="/" aria-label="KosKita · Beranda">
      <span className="brand-mark"><House size={20} strokeWidth={2.4} aria-hidden /></span>
      <span>Kos<span className="brand-accent">Kita</span></span>
    </Link>
  );
}
