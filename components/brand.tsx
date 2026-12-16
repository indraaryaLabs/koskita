import Link from "next/link";
import { House } from "lucide-react";

export function Brand({ className = "", href = "/" }: { className?: string; href?: string }) {
  return (
    <Link className={`brand ${className}`} href={href} aria-label="KosKita · Beranda">
      <span className="brand-mark"><House size={20} strokeWidth={2.4} aria-hidden /></span>
      <span>Kos<span className="brand-accent">Kita</span></span>
    </Link>
  );
}
