import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Building2 } from "lucide-react";
import { SideNav, BottomNav } from "@/components/nav";
import { Brand } from "@/components/brand";
import { EmptyState } from "@/components/ui";
import { getOwnerContext, missingEnv } from "@/lib/supabase";

type ShellProps = {
  children: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  demo?: boolean;
  workspace?: string;
  email?: string;
  caretaker?: boolean;
};

export function WorkspaceShell({ children, title, description, action, demo, workspace, email, caretaker }: ShellProps) {
  return (
    <div className="workspace">
      <a className="skip-link" href="#workspace-main">Lewati ke konten</a>
      <SideNav workspace={workspace} email={email} demo={demo} caretaker={caretaker} />
      <div className="workspace-body">
        <div className="workspace-top">
          <Brand className="workspace-mobile-brand" />
          <div className="workspace-context"><Building2 size={17} aria-hidden /> <span>{workspace || "KosKita"}</span></div>
          {demo ? <Link className="demo-entry" href="/login?mode=daftar">Buat akun <ArrowRight size={15} aria-hidden /></Link> : <div className="workspace-role">{caretaker ? "Pengelola" : "Pemilik"}</div>}
        </div>
        <main id="workspace-main" className="workspace-main">
          {demo && <div className="demo-notice"><span /> Mode demo · data contoh</div>}
          <header className="workspace-heading">
            <div>
              <h1>{title}</h1>
              {description && <p>{description}</p>}
            </div>
            {action}
          </header>
          {children}
        </main>
      </div>
      <BottomNav demo={demo} />
    </div>
  );
}

export async function OwnerShell({ children, title, description, action, caretakerAllowed = true }: Omit<ShellProps, "demo" | "workspace" | "email" | "caretaker"> & { requireOrg?: boolean; caretakerAllowed?: boolean }) {
  if (missingEnv()) redirect("/demo");
  const ctx = await getOwnerContext();
  if (!ctx) redirect("/login");
  if (!ctx.org) redirect("/onboarding");

  const caretaker = ctx.org.role === "caretaker";
  return (
    <WorkspaceShell title={title} description={description} action={action} workspace={ctx.org.orgName} email={ctx.user.email} caretaker={caretaker}>
      {caretaker && !caretakerAllowed ? <EmptyState title="Khusus pemilik" description="Buka menu lainnya untuk melanjutkan pekerjaan Anda." /> : children}
    </WorkspaceShell>
  );
}
