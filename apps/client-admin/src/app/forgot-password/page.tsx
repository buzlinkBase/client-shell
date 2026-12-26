import { AuthCard } from "@onepunch/client-ui/shell/auth-card";
import { signedOutBranding } from "@/server/page";
import { ForgotForm } from "./forgot-form";

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ agency?: string }>;
}) {
  return (
    <AuthCard
      title="Reset your password"
      subtitle="We'll email you a link to set a new one."
      branding={await signedOutBranding((await searchParams).agency)}
    >
      <ForgotForm />
    </AuthCard>
  );
}
