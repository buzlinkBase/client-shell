import { App, Select } from "antd";
import { useState } from "react";
import {
  errorText,
  navigation,
  switchClient,
} from "@onepunch/client-core/browser/shell-client";
import type { ClientAppKey, ShellView } from "@onepunch/client-core/types";

/** The header's client switcher. Shows only for someone who belongs to more than one client. */
export function ClientSwitcher({
  view,
  current,
}: {
  view: ShellView;
  current: ClientAppKey;
}) {
  const { message } = App.useApp();
  const [switching, setSwitching] = useState(false);
  if (view.clients.length < 2) return null;

  async function choose(clientId: string) {
    if (clientId === view.client.id) return;
    setSwitching(true);
    try {
      const { apps } = await switchClient(clientId);
      // The new client may not have this app: Client Admin then shows what it does have.
      const admin = apps.find((app) => app.key === "admin");
      navigation.go(
        apps.some((app) => app.key === current) || !admin
          ? "/"
          : `${admin.url}/`,
      );
    } catch (error) {
      message.error(errorText(error, "Could not switch client."));
      setSwitching(false);
    }
  }

  // The company is only worth naming when they work with more than one.
  const severalCompanies =
    new Set(view.clients.map((c) => c.companyName)).size > 1;

  return (
    <Select
      aria-label="Client"
      className="w-36 min-w-0 sm:w-52"
      popupMatchSelectWidth={false}
      showSearch={
        view.clients.length > 8 ? { optionFilterProp: "title" } : false
      }
      value={view.client.id}
      loading={switching}
      disabled={switching}
      onChange={(clientId) => void choose(clientId)}
      options={view.clients.map((c) => ({
        value: c.id,
        title: c.name,
        label:
          severalCompanies && c.companyName
            ? `${c.name} · ${c.companyName}`
            : c.name,
      }))}
    />
  );
}
