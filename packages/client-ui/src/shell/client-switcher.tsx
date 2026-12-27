import {
  CheckOutlined,
  SearchOutlined,
  UserSwitchOutlined,
} from "@ant-design/icons";
import { App, Button, Input, Popover, Tooltip } from "antd";
import { useState } from "react";
import {
  errorText,
  navigation,
  switchClient,
} from "@onepunch/client-core/browser/shell-client";
import type { ClientAppKey, ShellView } from "@onepunch/client-core/types";

/** With more clients than this, the list gets a search box. */
const SEARCH_FROM = 8;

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
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  if (view.clients.length < 2) return null;

  async function choose(clientId: string) {
    setOpen(false);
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

  const term = search.trim().toLowerCase();
  const found = view.clients.filter((c) =>
    `${c.name} ${c.companyName ?? ""}`.toLowerCase().includes(term),
  );

  const list = (
    <div className="flex w-64 max-w-full flex-col sm:w-72 gap-2">
      {view.clients.length > SEARCH_FROM ? (
        <Input
          allowClear
          prefix={<SearchOutlined />}
          placeholder="Search clients"
          aria-label="Search clients"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      ) : null}
      <div
        role="group"
        aria-label="Clients"
        className="cp-scroll flex max-h-80 flex-col gap-1 overflow-y-auto"
      >
        {found.map((c) => {
          const chosen = c.id === view.client.id;
          return (
            <button
              key={c.id}
              type="button"
              aria-current={chosen ? "true" : undefined}
              onClick={() => void choose(c.id)}
              className={`flex w-full cursor-pointer items-center gap-3 rounded-lg border-0 px-3 py-2 text-left font-[inherit] ${chosen ? "bg-primary/10" : "bg-transparent hover:bg-gray-100"}`}
            >
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-gray-900">
                  {c.name}
                </span>
                {severalCompanies && c.companyName ? (
                  <span className="block text-xs text-gray-500">
                    {c.companyName}
                  </span>
                ) : null}
              </span>
              {chosen ? <CheckOutlined className="text-primary" /> : null}
            </button>
          );
        })}
        {found.length === 0 ? (
          <div className="px-3 py-2 text-sm text-gray-500">
            No client matches.
          </div>
        ) : null}
      </div>
    </div>
  );

  return (
    <Popover
      content={list}
      trigger="click"
      placement="bottom"
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setSearch("");
      }}
    >
      <Tooltip title={open ? "" : "Switch client"}>
        <Button
          aria-label="Switch client"
          aria-expanded={open}
          loading={switching}
          icon={<UserSwitchOutlined />}
        />
      </Tooltip>
    </Popover>
  );
}
