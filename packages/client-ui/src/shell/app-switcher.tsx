import {
  AppstoreOutlined,
  CheckOutlined,
  EnvironmentOutlined,
  SettingOutlined,
  SolutionOutlined,
} from "@ant-design/icons";
import { Button, Popover, Tooltip } from "antd";
import { useState, type ReactNode } from "react";
import {
  SETUP_PERMISSIONS,
  holds,
  isClientAdmin,
} from "@onepunch/client-core/permissions";
import type {
  AppLink,
  ClientAppKey,
  ShellView,
} from "@onepunch/client-core/types";

export const APP_ICONS: Record<ClientAppKey, ReactNode> = {
  admin: <SettingOutlined />,
  clientportal: <SolutionOutlined />,
  patrol: <EnvironmentOutlined />,
};

/** Whether Client Admin holds anything for this person besides their own profile (which the account menu already opens). */
const managesPeople = ({ client }: ShellView) =>
  isClientAdmin(client) ||
  Object.values(SETUP_PERMISSIONS).some((permission) =>
    holds(client, permission),
  );

/** The apps worth switching between from `current`. With fewer than two there is nothing to switch, so no switcher shows. */
export function switchableApps(
  view: ShellView,
  current: ClientAppKey,
): AppLink[] {
  const apps = view.apps.filter(
    (app) => app.key !== "admin" || current === "admin" || managesPeople(view),
  );
  return apps.length > 1 ? apps : [];
}

/** The header's app switcher. Shows only when there is another app to go to. */
export function AppSwitcher({
  view,
  current,
}: {
  view: ShellView;
  current: ClientAppKey;
}) {
  const [open, setOpen] = useState(false);
  const apps = switchableApps(view, current);
  if (apps.length === 0) return null;

  const list = (
    <nav
      aria-label="Apps"
      className="flex w-64 max-w-full flex-col sm:w-72 gap-1"
    >
      {apps.map((app) => (
        <a
          key={app.key}
          href={app.key === current ? "/" : `${app.url}/`}
          aria-current={app.key === current ? "true" : undefined}
          className={`flex items-center gap-3 rounded-lg px-3 py-2 no-underline ${app.key === current ? "bg-primary/10" : "hover:bg-gray-100"}`}
        >
          <span className="text-lg leading-none text-primary">
            {APP_ICONS[app.key]}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-gray-900">
              {app.name}
            </span>
            <span className="block text-xs text-gray-500">
              {app.description}
            </span>
          </span>
          {app.key === current ? (
            <CheckOutlined className="text-primary" />
          ) : null}
        </a>
      ))}
    </nav>
  );

  return (
    <Popover
      content={list}
      trigger="click"
      placement="bottom"
      open={open}
      onOpenChange={setOpen}
    >
      <Tooltip title={open ? "" : "Switch app"}>
        <Button
          aria-label="Switch app"
          aria-expanded={open}
          icon={<AppstoreOutlined />}
        />
      </Tooltip>
    </Popover>
  );
}
