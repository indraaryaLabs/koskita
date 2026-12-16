import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, DoorOpen, ReceiptText, Smartphone } from "lucide-react";
import { Brand } from "@/components/brand";

const features = [
  { icon: DoorOpen, title: "Kamar & penghuni", description: "Cek kamar kosong, kontrak aktif, dan kamar yang sedang diperbaiki dari satu daftar." },
  { icon: ReceiptText, title: "Tagihan & pembayaran", description: "Terbitkan tagihan berkala, siapkan pengingat WhatsApp, dan terbitkan kwitansi setelah verifikasi." },
  { icon: Smartphone, title: "Portal penghuni", description: "Penghuni bisa mengecek tagihan, mengunggah bukti transfer, dan melaporkan kerusakan dari tautan pribadi." },
];

export function Landing() {
  return (
    <div className="marketing">
      <header className="marketing-header">
        <Brand />
        <nav aria-label="Navigasi situs">
          <a href="#fitur" className="marketing-feature-link">Fitur</a>
          <Link href="/login" className="marketing-login">Masuk</Link>
          <Link href="/login?mode=daftar" className="btn btn-primary">Buat akun <ArrowUpRight size={17} aria-hidden /></Link>
        </nav>
      </header>
      <main className="marketing-main">
        <section className="marketing-hero">
          <div className="marketing-copy">
            <p className="marketing-kicker"><span /> Manajemen kos</p>
            <h1>Kelola kos<br className="hero-break" /> dalam satu<br className="hero-break" /> tempat<span>.</span></h1>
            <p className="marketing-description">Dari kamar kosong sampai tagihan lunas. Pantau penghuni, cek bukti bayar, dan tangani perbaikan langsung dari HP.</p>
            <div className="marketing-actions">
              <Link href="/demo" className="btn btn-primary">Coba demo <ArrowRight size={19} aria-hidden /></Link>
              <a href="#fitur" className="marketing-text-link">Lihat fitur <ArrowDown size={17} aria-hidden /></a>
            </div>
          </div>
          <div className="marketing-visual">
            <Image src="/koskita-courtyard.webp" alt="Halaman dalam kos dua lantai dengan tanaman tropis" fill priority sizes="(max-width: 800px) 100vw, 49vw" />
            <div className="hero-preview-card">
              <div className="hero-preview-heading"><DoorOpen size={18} aria-hidden /><span>Status kamar</span><small>Contoh</small></div>
              <div className="hero-preview-data"><strong>12<span>/16</span></strong><span>Kamar terisi</span></div>
              <div className="hero-preview-progress"><span /></div>
            </div>
          </div>
        </section>
        <section className="marketing-features" id="fitur" aria-label="Fitur KosKita">
          {features.map(({ icon: Icon, title, description }) => (
            <article key={title}>
              <span className="feature-icon"><Icon size={22} strokeWidth={1.8} aria-hidden /></span>
              <div><h2>{title}</h2><p>{description}</p></div>
            </article>
          ))}
        </section>
      </main>
      <footer className="marketing-footer">
        <Brand />
        <nav aria-label="Informasi"><Link href="/privasi">Privasi</Link><Link href="/syarat">Syarat layanan</Link></nav>
      </footer>
    </div>
  );
}
