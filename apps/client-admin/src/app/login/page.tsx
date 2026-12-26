import { redirect } from "next/navigation";
import { landingUrl } from "@onepunch/client-core/apps/apps";
import { shellEnv } from "@onepunch/client-core/server/env";
import { pageShell } from "@onepunch/client-core/server/page";
import { AuthCard } from "@onepunch/client-ui/shell/auth-card";
import { signedOutBranding } from "@/server/page";
import { LoginForm } from "./login-form";

type Search = Partial<
  Record<"returnUrl" | "agency" | "joined" | "password", string>
>;

function noticeOf({ joined, password }: Search): string | undefined {
  if (joined)
    return "You have been added. Sign in with your usual password to continue.";
  if (password) return "Your password was changed. Sign in with the new one.";
  return undefined;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const search = await searchParams;
  const shell = await pageShell();
  if (shell.state === "ready")
    redirect(
      landingUrl(
        shell.view.apps.map((app) => app.key),
        shellEnv().appUrls,
        search.returnUrl,
      ),
    );
  if (shell.state === "unavailable") redirect("/no-access");
  return (
    <AuthCard
      title="Welcome Back"
      subtitle="Sign in to open your company's apps."
      branding={await signedOutBranding(search.agency)}
    >
      <LoginForm returnUrl={search.returnUrl} notice={noticeOf(search)} />
    </AuthCard>
  );
}
