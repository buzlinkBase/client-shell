"use client";

import { Alert, Button, Form } from "antd";
import { useState } from "react";
import {
  errorText,
  navigation,
  request,
} from "@onepunch/client-core/browser/shell-client";
import {
  NewPasswordFields,
  type NewPassword,
} from "@/components/new-password-fields";
import { SignInLink } from "@/components/sign-in-link";
import type { InvitePreview } from "@/lib/types";

export function AcceptInviteForm({
  token,
  preview,
}: {
  token: string;
  preview: InvitePreview;
}) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function accept(password?: string) {
    setBusy(true);
    setError(null);
    try {
      const { url } = await request<{ url: string }>(
        "/api/auth/accept-invite",
        { json: { token, password } },
      );
      navigation.go(url);
    } catch (e) {
      setError(errorText(e, "Could not accept the invitation."));
      setBusy(false);
    }
  }

  const failure = error ? (
    <Alert type="error" title={error} showIcon className="mb-4" />
  ) : null;

  if (preview.accountExists)
    return (
      <>
        {failure}
        <p className="mt-0 mb-2 text-sm text-gray-600">
          Continue to add {preview.clientName} to your account, then sign in
          with your usual password.
        </p>
        <p className="mt-0 mb-4 text-xs text-gray-500">
          If you normally sign in with Google and have no password, choose
          &quot;Forgot password?&quot; on the sign-in page to create one.
        </p>
        <Button
          size="large"
          type="primary"
          block
          loading={busy}
          onClick={() => void accept()}
        >
          Continue to sign in
        </Button>
      </>
    );

  return (
    <Form<NewPassword>
      layout="vertical"
      onFinish={({ newPassword }) => accept(newPassword)}
      requiredMark={false}
    >
      {failure}
      <NewPasswordFields />
      <Button
        size="large"
        type="primary"
        htmlType="submit"
        block
        loading={busy}
      >
        Set password and sign in
      </Button>
      <SignInLink>Already have an account? Sign in</SignInLink>
    </Form>
  );
}
