import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageShell } from "@onepunch/client-core/server/page";
import { AdminFrame } from "@/components/admin-frame";
import { hrisOrigin } from "@/server/hris";
import { requireView } from "@/server/page";

export async function generateMetadata(): Promise<Metadata> {
  const shell = await pageShell();
  const company =
    shell.state === "ready" ? shell.view.branding?.name : undefined;
  return { title: company ? `${company} | Client Admin` : "Client Admin" };
}

export default async function ShellLayout({
  children,
}: {
  children: ReactNode;
}) {
  const view = await requireView();
  const hris = hrisOrigin();
  return (
    <AdminFrame view={view} hrisUrl={hris ? `${hris}/login` : undefined}>
      {children}
    </AdminFrame>
  );
}
