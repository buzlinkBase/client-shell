import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  COMPANY_COOKIE,
  brandingOf,
  idOf,
} from "@onepunch/client-core/server/branding";
import { pageShell } from "@onepunch/client-core/server/page";
import type { CurrentClient, ShellView } from "@onepunch/client-core/types";

/** The signed-in person for a page inside the frame; someone who may not open the page goes to Home. */
export async function requireView(
  allowed: (client: CurrentClient) => boolean = () => true,
): Promise<ShellView> {
  const shell = await pageShell();
  if (shell.state === "signed-out") redirect("/login");
  if (shell.state === "unavailable") redirect("/no-access");
  if (!allowed(shell.view.client)) redirect("/");
  return shell.view;
}

/** The brand of a signed-out page: a link may name the company, otherwise it is the one this browser last signed in to. */
export const signedOutBranding = async (company?: string) =>
  brandingOf(idOf(company) ?? (await cookies()).get(COMPANY_COOKIE)?.value);
