import { ApiError, callAuth } from "@onepunch/client-core/server/api-client";
import { AuthCard } from "@onepunch/client-ui/shell/auth-card";
import { SignInLink } from "@/components/sign-in-link";
import type { InvitePreview } from "@/lib/types";
import { signedOutBranding } from "@/server/page";
import { AcceptInviteForm } from "./accept-invite-form";

type Outcome =
  | { kind: "preview"; preview: InvitePreview }
  | { kind: "invalid" }
  | { kind: "unavailable" };

/** What the link is for, before asking for anything. */
async function load(token: string): Promise<Outcome> {
  if (!token) return { kind: "invalid" };
  try {
    const preview = await callAuth<InvitePreview>(
      `invitations/preview?token=${encodeURIComponent(token)}`,
    );
    return preview.valid ? { kind: "preview", preview } : { kind: "invalid" };
  } catch (error) {
    // Too many requests says nothing about the link.
    const refused =
      error instanceof ApiError && error.status < 500 && error.status !== 429;
    return { kind: refused ? "invalid" : "unavailable" };
  }
}

export default async function AcceptInvitePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; agency?: string }>;
}) {
  const { token = "", agency } = await searchParams;
  const [branding, outcome] = await Promise.all([
    signedOutBranding(agency),
    load(token),
  ]);

  if (outcome.kind === "invalid")
    return (
      <AuthCard
        title="This link can't be used"
        subtitle="It has expired, was already used, or was replaced by a newer invitation."
        branding={branding}
      >
        <p className="m-0 text-sm text-gray-600">
          Ask the person who invited you to send it again, then open the new
          link from your email.
        </p>
        <SignInLink>Go to sign in</SignInLink>
      </AuthCard>
    );

  if (outcome.kind === "unavailable")
    return (
      <AuthCard
        title="Please try again"
        subtitle="The invitation can't be checked right now."
        branding={branding}
      >
        <p className="m-0 text-center text-sm text-gray-600">
          Your link still works. Reload this page in a moment.
        </p>
      </AuthCard>
    );

  const { preview } = outcome;
  const company = preview.companyName ? ` (${preview.companyName})` : "";
  return (
    <AuthCard
      title={
        preview.accountExists
          ? `Join ${preview.clientName}`
          : "Set your password"
      }
      subtitle={
        preview.accountExists
          ? `${preview.email} already has an account, so there is no password to set.`
          : `Choose a password to join ${preview.clientName}${company} as ${preview.email}.`
      }
      branding={branding}
    >
      <AcceptInviteForm token={token} preview={preview} />
    </AuthCard>
  );
}
