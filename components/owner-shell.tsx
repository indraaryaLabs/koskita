import { CalendarDays, ChevronRight } from "lucide-react";
import { formatTanggal } from "@/lib/constants";
import { redirect } from "next/navigation";
import { WorkspaceNav, BottomNav } from "@/components/nav";
import { WorkspaceMotion } from "@/components/workspace-motion";
import { EmptyState } from "@/components/ui";
import { getOwnerContext, missingEnv } from "@/lib/supabase";

type ShellProps = {
  children: React.ReactNode;
  title: string;
  description?: string;
  date?: string;
  action?: React.ReactNode;
  demo?: boolean;
  workspace?: string;
  email?: string;
  caretaker?: boolean;
};

export function WorkspaceShell({ children, title, description, date, action, demo, workspace, email, caretaker }: ShellProps) {
  return (
    <div className="workspace">
      <a className="skip-link" href="#workspace-main">Lewati ke konten</a>
      <WorkspaceNav workspace={workspace} email={email} demo={demo} caretaker={caretaker} />
      <div className="workspace-context">
        <div className="workspace-context-inner">
          <p><span>{workspace ?? "KosKita"}</span><ChevronRight size={14} aria-hidden /><strong>{title}</strong></p>
          {demo && <span>Data contoh</span>}
        </div>
      </div>
      <main id="workspace-main" className="workspace-main">
        <WorkspaceMotion>
          <header className="workspace-heading">
            <div>
              {date && <time className="workspace-date" dateTime={date}><CalendarDays size={14} aria-hidden /> {formatTanggal(date)}</time>}
              <h1>{title}</h1>
              {description && <p>{description}</p>}
            </div>
            {action}
          </header>
          {children}
        </WorkspaceMotion>
      </main>
      <BottomNav demo={demo} />
    </div>
  );
}

export async function OwnerShell({ children, title, description, date, action, caretakerAllowed = true }: Omit<ShellProps, "demo" | "workspace" | "email" | "caretaker"> & { requireOrg?: boolean; caretakerAllowed?: boolean }) {
  if (missingEnv()) redirect("/demo");
  const ctx = await getOwnerContext();
  if (!ctx) redirect("/login");
  if (!ctx.org) redirect("/onboarding");

  const caretaker = ctx.org.role === "caretaker";
  return (
    <WorkspaceShell title={title} description={description} date={date} action={action} workspace={ctx.org.orgName} email={ctx.user.email} caretaker={caretaker}>
      {caretaker && !caretakerAllowed ? <EmptyState title="Khusus pemilik" description="Buka menu lainnya untuk melanjutkan pekerjaan Anda." /> : children}
    </WorkspaceShell>
  );
}
