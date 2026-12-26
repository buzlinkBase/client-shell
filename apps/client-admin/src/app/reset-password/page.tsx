import { AuthCard } from "@onepunch/client-ui/shell/auth-card";
import { signedOutBranding } from "@/server/page";
import { ResetForm } from "./reset-form";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; email?: string; agency?: string }>;
}) {
  const { token, email, agency } = await searchParams;
  return (
    <AuthCard
      title="Choose a new password"
      subtitle="Pick a password you have not used before."
      branding={await signedOutBranding(agency)}
    >
      <ResetForm token={token ?? ""} email={email ?? ""} />
    </AuthCard>
  );
}
