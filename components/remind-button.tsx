"use client";

import { Copy, MessageCircle } from "lucide-react";
import { buildWaLink } from "@/lib/data";
import { toast } from "sonner";
import { openWindowSafe } from "@/lib/open";

/**
 * Menyamber tombol "Ingatkan": membuka WhatsApp dengan pesan yang terisi
 * dan mencatat log pengingat di server. TANPA tombol = tanpa kirim (PRD F5).
 */
export function RemindButton({
  waUrl,
  invoiceId,
  template,
  className,
  disabled,
  children,
}: {
  waUrl: string;
  invoiceId: string;
  template: string;
  className?: string;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  async function onClick(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    if (disabled) return;
    openWindowSafe(waUrl);
    const res = await fetch("/api/reminders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ invoice_id: invoiceId, template }),
    });
    if (!res.ok) {
      toast.error("Pengingat tidak tercatat. Coba lagi.");
    } else {
      toast.success("Pengingat tercatat. WhatsApp terbuka di tab baru.");
    }
  }

  return (
    <a href={waUrl} target="_blank" rel="noopener noreferrer" onClick={onClick} className={className} aria-disabled={disabled}>
      {children}
    </a>
  );
}

export function CopyButton({ url, className }: { url: string; className?: string }) {
  async function onClick(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    try {
      await navigator.clipboard.writeText(new URL(url, window.location.origin).href);
      toast.success("Tautan portal tersalin.");
    } catch {
      toast.error("Tautan belum bisa disalin. Coba lagi.");
    }
  }
  return (
    <button type="button" onClick={onClick} className={className}>
      <Copy size={16} aria-hidden /> Salin tautan
    </button>
  );
}


export function PortalLinkActions({ token, phone }: { token: string; phone?: string | null }) {
  const path = `/portal/${token}`;
  return (
    <div className="flex flex-wrap gap-2">
      <CopyButton url={path} className="btn btn-ghost" />
      {phone && <button className="btn btn-ghost" type="button" onClick={() => {
        const url = new URL(path, window.location.origin).href;
        openWindowSafe(buildWaLink(phone, `Halo, ini tautan portal penghuni untuk cek tagihan, bukti bayar, dan kwitansi: ${url}`));
      }}><MessageCircle size={16} aria-hidden /> Kirim WhatsApp</button>}
    </div>
  );
}
