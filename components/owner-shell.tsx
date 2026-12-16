import { redirect } from "next/navigation";
import { WorkspaceNav, BottomNav } from "@/components/nav";
import { WorkspaceMotion } from "@/components/workspace-motion";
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
      <WorkspaceNav workspace={workspace} email={email} demo={demo} caretaker={caretaker} />
      <main id="workspace-main" className="workspace-main">
        <WorkspaceMotion>
          {demo && <p className="demo-notice">{workspace} <span>·</span> Data contoh</p>}
          <header className="workspace-heading">
            <div>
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
