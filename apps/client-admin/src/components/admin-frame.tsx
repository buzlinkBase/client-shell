"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useState, type ReactNode } from "react";
import type { ShellView } from "@onepunch/client-core/types";
import { ClientShell } from "@onepunch/client-ui/shell/client-shell";
import { CompanyTheme } from "@onepunch/client-ui/theme/company-theme";
import { HrisEntry } from "@/app/(shell)/hris-entry";
import { navSections } from "@/lib/navigation";

export function AdminFrame({
  view,
  hrisUrl,
  children,
}: {
  view: ShellView;
  /** The HRIS sign-in page, when an HRIS is set up. */
  hrisUrl?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [trialClosed, setTrialClosed] = useState(false);
  const closeTrial = useCallback(() => setTrialClosed(true), []);
  // The HRIS sign-in from here is part of the Client Portal.
  const offerHris = view.apps.some((a) => a.key === "clientportal");
  return (
    <CompanyTheme color={view.branding?.primaryColor}>
      <ClientShell
        view={view}
        app="admin"
        sections={navSections(view.client)}
        pathname={pathname}
        link={Link}
        onNavigate={(path) => router.push(path)}
        sidebarExtra={
          hrisUrl && offerHris ? (
            <HrisEntry
              userId={view.account.id}
              hrisUrl={hrisUrl}
              trialClosed={trialClosed}
              onCloseTrial={closeTrial}
            />
          ) : null
        }
        title={pathname === "/profile" ? "My profile" : undefined}
      >
        {children}
      </ClientShell>
    </CompanyTheme>
  );
}
