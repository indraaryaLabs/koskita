import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "KosKita — Kelola kos Anda dengan tenang",
  description:
    "Tagihan otomatis, pengingat sekali ketuk, bukti bayar, dan kwitansi untuk kos 5–30 kamar.",
  openGraph: { title: "KosKita", description: "Kelola kos Anda dengan tenang" },
};

export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f5f6f0" }, { media: "(prefers-color-scheme: dark)", color: "#131a17" }],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body className="min-h-dvh">
        {children}
        <Toaster style={{ background: "var(--color-surface)", color: "var(--color-ink)" }} />
      </body>
    </html>
  );
}
