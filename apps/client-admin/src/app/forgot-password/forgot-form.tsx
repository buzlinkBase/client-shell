"use client";

import { Alert, Button, Form, Input } from "antd";
import { useState } from "react";
import { errorText, request } from "@onepunch/client-core/browser/shell-client";
import { SignInLink } from "@/components/sign-in-link";

export function ForgotForm() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(values: { email: string }) {
    setBusy(true);
    setError(null);
    try {
      await request("/api/auth/forgot-password", { json: values });
      setSent(true);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  if (sent)
    return (
      <>
        <Alert
          type="success"
          showIcon
          title="If that email belongs to an account, a reset link is on its way."
        />
        <SignInLink />
      </>
    );

  return (
    <Form layout="vertical" onFinish={submit} requiredMark={false}>
      {error ? (
        <Alert type="error" title={error} showIcon className="mb-4" />
      ) : null}
      <Form.Item
        label="Email"
        name="email"
        rules={[
          { required: true, type: "email", message: "Enter your email." },
        ]}
      >
        <Input size="large" autoComplete="username" />
      </Form.Item>
      <Button
        size="large"
        type="primary"
        htmlType="submit"
        block
        loading={busy}
      >
        Send reset link
      </Button>
      <SignInLink />
    </Form>
  );
}
