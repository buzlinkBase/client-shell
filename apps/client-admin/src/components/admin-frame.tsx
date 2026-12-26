"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import type { ShellView } from "@onepunch/client-core/types";
import { ClientShell } from "@onepunch/client-ui/shell/client-shell";
import { CompanyTheme } from "@onepunch/client-ui/theme/company-theme";
import { navSections } from "@/lib/navigation";

export function AdminFrame({
  view,
  children,
}: {
  view: ShellView;
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  return (
    <CompanyTheme color={view.branding?.primaryColor}>
      <ClientShell
        view={view}
        app="admin"
        sections={navSections(view.client)}
        pathname={pathname}
        link={Link}
        onNavigate={(path) => router.push(path)}
        title={pathname === "/profile" ? "My profile" : undefined}
      >
        {children}
      </ClientShell>
    </CompanyTheme>
  );
}
