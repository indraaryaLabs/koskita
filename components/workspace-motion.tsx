"use client";

import { usePathname } from "next/navigation";

export function WorkspaceMotion({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return <div key={path} className="workspace-motion">{children}</div>;
}
