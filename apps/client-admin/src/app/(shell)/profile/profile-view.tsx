"use client";

import { App, Avatar, Button, Form, Input, Tag } from "antd";
import { useState } from "react";
import {
  errorText,
  navigation,
  request,
} from "@onepunch/client-core/browser/shell-client";
import type { Account } from "@onepunch/client-core/types";
import { PageHeader } from "@onepunch/client-ui/components/page-header";
import { initialsOf } from "@onepunch/client-ui/shell/navigation";
import {
  NewPasswordFields,
  type NewPassword,
} from "@/components/new-password-fields";

interface PasswordForm extends NewPassword {
  currentPassword: string;
}

export function ProfileView({
  account,
  clientName,
  roles,
}: {
  account: Account;
  clientName: string;
  roles: string[];
}) {
  const { message } = App.useApp();
  const [saving, setSaving] = useState(false);

  async function changePassword({
    currentPassword,
    newPassword,
  }: PasswordForm) {
    setSaving(true);
    try {
      await request("/api/auth/change-password", {
        json: { currentPassword, newPassword },
      });
      // Every session of the account has ended, this one included.
      navigation.go("/login?password=changed");
    } catch (error) {
      message.error(errorText(error, "Could not change the password."));
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <section className="cp-card p-4 sm:p-6">
        <PageHeader
          title="My profile"
          description="One sign-in for every app and every client you work with."
        />
        <div className="flex items-center gap-4">
          <Avatar
            size={56}
            className="shrink-0 bg-primary/15! text-lg font-semibold text-primary!"
          >
            {initialsOf(account.name)}
          </Avatar>
          <div className="min-w-0">
            <div className="truncate text-base font-semibold">
              {account.name}
            </div>
            <div className="truncate text-sm text-gray-500">
              {account.email}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1">
              <span className="text-xs text-gray-500">{clientName}:</span>
              {roles.map((role) => (
                <Tag key={role} className="m-0">
                  {role}
                </Tag>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="cp-card p-4 sm:p-6">
        <h2 className="m-0 mb-1 text-base font-semibold">Change password</h2>
        <p className="m-0 mb-4 text-sm text-gray-500">
          You&apos;ll be signed out everywhere and sign in again with the new
          password.
        </p>
        <Form<PasswordForm>
          layout="vertical"
          requiredMark={false}
          onFinish={changePassword}
          className="max-w-md"
        >
          <Form.Item
            label="Current password"
            name="currentPassword"
            rules={[
              { required: true, message: "Enter your current password." },
            ]}
          >
            <Input.Password size="large" autoComplete="current-password" />
          </Form.Item>
          <NewPasswordFields notSameAs="currentPassword" />
          <Button type="primary" htmlType="submit" loading={saving}>
            Change password
          </Button>
        </Form>
      </section>
    </div>
  );
}
