"use client";

import { CheckCircleFilled, MinusCircleOutlined } from "@ant-design/icons";
import { Form, Input } from "antd";
import { PASSWORD_RULES, strongEnough } from "@/lib/password";

export interface NewPassword {
  newPassword: string;
  confirmPassword: string;
}

/** A new password, the rules it has to meet (each turns green as it is met), and the same password again. Goes inside a Form. */
export function NewPasswordFields({ notSameAs }: { notSameAs?: string }) {
  const typed = Form.useWatch<string | undefined>("newPassword") ?? "";
  return (
    <>
      <Form.Item
        label="New password"
        name="newPassword"
        dependencies={notSameAs ? [notSameAs] : undefined}
        rules={[
          { required: true, message: "Enter a new password." },
          ({ getFieldValue }) => ({
            validator: async (_, value?: string) => {
              if (!value) return;
              if (!strongEnough(value))
                throw new Error("The password doesn't meet every rule below.");
              if (notSameAs && value === getFieldValue(notSameAs))
                throw new Error(
                  "Choose a password different from your current one.",
                );
            },
          }),
        ]}
      >
        <Input.Password size="large" autoComplete="new-password" />
      </Form.Item>
      <ul
        className="m-0 mb-4 flex list-none flex-col gap-1 p-0 text-xs"
        aria-label="Password rules"
      >
        {PASSWORD_RULES.map((rule) => {
          const met = rule.test(typed);
          return (
            <li
              key={rule.label}
              className={`flex items-center gap-2 ${met ? "text-green-600" : "text-gray-500"}`}
            >
              {met ? (
                <CheckCircleFilled aria-label="Met" />
              ) : (
                <MinusCircleOutlined aria-label="Not met" />
              )}
              <span>{rule.label}</span>
            </li>
          );
        })}
      </ul>
      <Form.Item
        label="Confirm new password"
        name="confirmPassword"
        dependencies={["newPassword"]}
        rules={[
          { required: true, message: "Enter the new password again." },
          ({ getFieldValue }) => ({
            validator: async (_, value?: string) => {
              if (value && value !== getFieldValue("newPassword"))
                throw new Error("The passwords don't match.");
            },
          }),
        ]}
      >
        <Input.Password size="large" autoComplete="new-password" />
      </Form.Item>
    </>
  );
}
