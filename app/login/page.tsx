"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { ArrowRight, CircleAlert } from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Brand } from "@/components/brand";
import { supabaseUrl, supabaseAnonKey } from "@/lib/expose";
import { authDestination } from "@/lib/auth-redirect";

export default function LoginPage() {
  return <Suspense><LoginForm /></Suspense>;
}

function LoginForm() {
  const params = useSearchParams();
  const registering = params.get("mode") === "daftar";
  const next = authDestination(params.get("next"));
  const modeChangeUrl = registering ? `/login?next=${encodeURIComponent(next)}` : `/login?mode=daftar&next=${encodeURIComponent(next)}`;
  const [method, setMethod] = useState<"password" | "link">("password");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState("");
  const [error, setError] = useState("");
  const linked = Boolean(supabaseUrl && supabaseAnonKey);
  const authError = error || (params.get("err") ? "Tautan masuk gagal diverifikasi. Silakan coba lagi." : "");

  async function withClient(action: (client: SupabaseClient, callback: string) => Promise<void>) {
    if (!supabaseUrl || !supabaseAnonKey) return;
    setBusy(true);
    setError("");
    try {
      const { createBrowserClient } = await import("@supabase/ssr");
      const client = createBrowserClient(supabaseUrl, supabaseAnonKey);
      const callback = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
      await action(client, callback);
    } catch {
      setError("Koneksi terputus. Silakan coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") || "").trim();
    const password = String(form.get("password") || "");
    await withClient(async (client, callback) => {
      if (registering) {
        const { data, error: signupError } = await client.auth.signUp({ email, password, options: { emailRedirectTo: callback } });
        if (signupError) setError("Akun belum dapat dibuat. Periksa email dan gunakan kata sandi minimal 6 karakter.");
        else if (data.session) window.location.assign(next);
        else setSent(email);
      } else if (method === "link") {
        const { error: otpError } = await client.auth.signInWithOtp({ email, options: { emailRedirectTo: callback, shouldCreateUser: false } });
        if (otpError) setError("Tautan belum bisa dikirim. Pastikan email sudah terdaftar lalu coba lagi.");
        else setSent(email);
      } else {
        const { error: signinError } = await client.auth.signInWithPassword({ email, password });
        if (signinError) setError("Email atau kata sandi tidak cocok. Jika baru mendaftar, periksa email konfirmasi.");
        else window.location.assign(next);
      }
    });
  }

  return (
    <main className="auth-page">
      <div className="auth-content">
        <Brand />
        <h1>{sent ? "Cek email Anda" : registering ? "Buat akun KosKita" : "Masuk ke KosKita"}</h1>
        {sent ? (
          <>
            <p className="auth-description">Buka tautan yang dikirim ke <strong>{sent}</strong> untuk melanjutkan.</p>
            <button type="button" className="btn btn-ghost" onClick={() => setSent("")}>Gunakan email lain</button>
          </>
        ) : (
          <>
            <p className="auth-description">{registering ? "Siapkan ruang kerja untuk mengelola kos Anda." : "Buka ruang kerja kamar, penghuni, dan tagihan Anda."}</p>
            {!linked && <p className="mb-4 rounded-xl bg-due-soft p-3 text-sm text-due">Ruang kerja akun belum terhubung. Anda tetap bisa mencoba demo.</p>}
            {!registering && (
              <div className="auth-methods" aria-label="Cara masuk">
                <button type="button" aria-pressed={method === "password"} onClick={() => { setMethod("password"); setError(""); }}>Kata sandi</button>
                <button type="button" aria-pressed={method === "link"} onClick={() => { setMethod("link"); setError(""); }}>Tautan email</button>
              </div>
            )}
            <form onSubmit={submit} className="space-y-3">
              <div><label className="label" htmlFor="email">Email</label><input id="email" className="input" name="email" required type="email" autoComplete="email" placeholder="nama@email.com" /></div>
              {(registering || method === "password") && <div><label className="label" htmlFor="password">Kata sandi</label><input id="password" className="input" name="password" required type="password" minLength={registering ? 6 : undefined} autoComplete={registering ? "new-password" : "current-password"} placeholder={registering ? "Minimal 6 karakter" : undefined} /></div>}
              {authError && <p className="flex gap-2 rounded-xl bg-late-soft p-3 text-sm text-late" role="alert"><CircleAlert size={17} className="shrink-0" aria-hidden /> {authError}</p>}
              <button className="btn btn-primary w-full" disabled={!linked || busy}>{busy ? "Memproses…" : registering ? "Buat akun" : method === "link" ? "Kirim tautan masuk" : "Masuk"} <ArrowRight size={17} aria-hidden /></button>
            </form>
            <button type="button" className="btn btn-ghost mt-3 w-full" disabled={!linked || busy} onClick={() => withClient(async (client, callback) => {
              const { error: oauthError } = await client.auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback } });
              if (oauthError) setError("Google belum bisa digunakan. Silakan gunakan email.");
            })}>{registering ? "Lanjutkan dengan Google" : "Masuk dengan Google"}</button>
            <div className="auth-footer"><Link href={modeChangeUrl} onClick={() => { setSent(""); setError(""); setMethod("password"); }}>{registering ? "Sudah punya akun? Masuk" : "Belum punya akun? Daftar"}</Link><Link href="/demo">Coba demo</Link></div>
          </>
        )}
      </div>
      <div className="auth-image"><Image src="/koskita-courtyard.webp" alt="" fill sizes="45vw" priority /></div>
    </main>
  );
}
