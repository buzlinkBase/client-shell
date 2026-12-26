import { redirect } from "next/navigation";
import { pageShell } from "@onepunch/client-core/server/page";
import { AuthCard } from "@onepunch/client-ui/shell/auth-card";
import { SignOutButton } from "@/components/sign-out-button";

/** For someone signed in who has nothing to open now: their access or their company was switched off, or a service is down. */
export default async function NoAccessPage() {
  const shell = await pageShell();
  if (shell.state === "ready") redirect("/");
  if (shell.state === "signed-out") redirect("/login");
  return (
    <AuthCard
      title="Nothing to open right now"
      subtitle={`Signed in as ${shell.email}`}
    >
      <p className="mt-0 mb-4 text-center text-sm text-gray-600">
        {shell.message}
      </p>
      <SignOutButton />
    </AuthCard>
  );
}
