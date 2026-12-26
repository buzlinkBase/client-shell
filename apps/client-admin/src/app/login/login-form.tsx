"use client";

import { LoginOutlined } from "@ant-design/icons";
import { Alert, Button, Form, Input } from "antd";
import Link from "next/link";
import { useEffect, useState } from "react";
import { landingUrl } from "@onepunch/client-core/apps/apps";
import {
  errorText,
  getSession,
  navigation,
  request,
} from "@onepunch/client-core/browser/shell-client";

export function LoginForm({
  returnUrl,
  notice,
}: {
  returnUrl?: string;
  notice?: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Coming from a link in an email, the browser holds back the session cookie for that first page, so someone already signed in lands
  // here. A request from this page does carry it: if there is a session, go where signing in would have led.
  useEffect(() => {
    let left = false;
    getSession()
      .then(({ apps }) => {
        if (left) return;
        const urls = Object.fromEntries(apps.map((app) => [app.key, app.url]));
        navigation.go(
          landingUrl(
            apps.map((app) => app.key),
            urls,
            returnUrl,
          ),
        );
      })
      .catch(() => undefined);
    return () => {
      left = true;
    };
  }, [returnUrl]);

  async function submit(values: { email: string; password: string }) {
    setBusy(true);
    setError(null);
    try {
      const { url } = await request<{ url: string }>("/api/auth/login", {
        json: { ...values, returnUrl },
      });
      navigation.go(url);
    } catch (e) {
      setError(errorText(e, "Sign-in failed."));
      setBusy(false);
    }
  }

  return (
    <Form layout="vertical" onFinish={submit} requiredMark={false}>
      {error ? (
        <Alert type="error" title={error} showIcon className="mb-4" />
      ) : null}
      {!error && notice ? (
        <Alert type="info" title={notice} showIcon className="mb-4" />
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
      <Form.Item
        label={
          <span className="flex items-baseline">
            Password
            <Link
              href="/forgot-password"
              className="ml-1.5 text-[13px] font-normal"
            >
              Forgot password?
            </Link>
          </span>
        }
        name="password"
        rules={[{ required: true, message: "Enter your password." }]}
      >
        <Input.Password size="large" autoComplete="current-password" />
      </Form.Item>
      <Button
        size="large"
        type="primary"
        htmlType="submit"
        icon={<LoginOutlined />}
        block
        loading={busy}
      >
        Sign In
      </Button>
    </Form>
  );
}
