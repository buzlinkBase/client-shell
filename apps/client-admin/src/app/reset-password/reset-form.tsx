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

export function ResetForm({ token, email }: { token: string; email: string }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!token || !email)
    return (
      <Alert
        type="error"
        showIcon
        title="This link is incomplete. Open it again from your email."
      />
    );

  async function submit({ newPassword }: NewPassword) {
    setBusy(true);
    setError(null);
    try {
      await request("/api/auth/reset-password", {
        json: { email, token, newPassword },
      });
      navigation.go("/login?password=changed");
    } catch (e) {
      setError(errorText(e, "Could not reset your password."));
      setBusy(false);
    }
  }

  return (
    <Form<NewPassword> layout="vertical" onFinish={submit} requiredMark={false}>
      {error ? (
        <Alert type="error" title={error} showIcon className="mb-4" />
      ) : null}
      <NewPasswordFields />
      <Button
        size="large"
        type="primary"
        htmlType="submit"
        block
        loading={busy}
      >
        Change password
      </Button>
      <SignInLink />
    </Form>
  );
}
