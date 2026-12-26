"use client";

import { LogoutOutlined } from "@ant-design/icons";
import { Button } from "antd";
import { useState } from "react";
import {
  navigation,
  signOut,
} from "@onepunch/client-core/browser/shell-client";

export function SignOutButton() {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      block
      size="large"
      icon={<LogoutOutlined />}
      loading={busy}
      onClick={() => {
        setBusy(true);
        void signOut()
          .catch(() => undefined)
          .then(() => navigation.go("/login"));
      }}
    >
      Sign out
    </Button>
  );
}
