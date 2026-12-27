"use client";

import {
  LogoutOutlined,
  MenuFoldOutlined,
  MenuOutlined,
  MenuUnfoldOutlined,
  SearchOutlined,
  StarFilled,
  StarOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { Avatar, Button, Drawer, Dropdown, Layout, Tooltip } from "antd";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { appName } from "@onepunch/client-core/apps/apps";
import {
  CLIENT_ATTRIBUTE,
  SIGN_IN_ATTRIBUTE,
  navigation,
  signOut,
} from "@onepunch/client-core/browser/shell-client";
import { isClientAdmin } from "@onepunch/client-core/permissions";
import type { ClientAppKey, ShellView } from "@onepunch/client-core/types";
import { useStored } from "../hooks/use-stored";
import { ThemePicker } from "../theme/theme-picker";
import { AppSwitcher } from "./app-switcher";
import { ClientSwitcher } from "./client-switcher";
import { CommandPalette } from "./command-palette";
import {
  ShellLink,
  initialsOf,
  pageAt,
  type LinkComponent,
  type NavSection,
} from "./navigation";
import { Sidebar } from "./sidebar";

const { Header, Sider, Content } = Layout;

const NONE: string[] = [];

export interface ClientShellProps {
  view: ShellView;
  /** The app this frame is in. */
  app: ClientAppKey;
  /** The pages this person may open. */
  sections: readonly NavSection[];
  pathname: string;
  link: LinkComponent;
  onNavigate: (path: string) => void;
  /** This app's own entries in the account menu, above "My profile". */
  accountItems?: {
    key: string;
    label: string;
    href: string;
    icon: ReactNode;
  }[];
  /** The page's name when it isn't in the menu. */
  title?: string;
  /** Beside the theme button, e.g. notifications. */
  headerExtra?: ReactNode;
  /** Above the person's card in the sidebar. */
  sidebarExtra?: ReactNode;
  children: ReactNode;
}

/** The frame of every client app: sidebar, top bar with the client and app switchers, and the page. */
export function ClientShell(props: ClientShellProps) {
  const {
    view,
    app,
    sections,
    pathname,
    link,
    onNavigate,
    accountItems = [],
    title,
    headerExtra,
    sidebarExtra,
    children,
  } = props;
  const { account, client, clients, branding } = view;
  const admin = view.apps.find((a) => a.key === "admin");
  const adminUrl = (path: string) =>
    app === "admin" || !admin ? path : `${admin.url}${path}`;
  const signInUrl = adminUrl("/login");
  const profileUrl = adminUrl("/profile");

  const [navOpen, setNavOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [collapsed, setCollapsed] = useStored("cs_nav_collapsed", false);
  const [closedGroups, setClosedGroups] = useStored(
    `cs_nav_closed:${app}`,
    NONE,
  );
  const [pins, setPins] = useStored(`cs_pins:${app}:${account.id}`, NONE);

  const current = pageAt(sections, pathname);
  const selected = current?.page.path ?? "";
  const pages = sections.flatMap((s) => s.pages);
  // A pin to a page this person may no longer open is simply not shown.
  const pinned = pins.flatMap((path) =>
    pages.filter((page) => page.path === path),
  );
  const isPinned = pins.includes(selected);
  const groups = sections.filter((s) => s.title !== null).map((s) => s.key);

  // The page was made for one client. If a re-render brings another one (switched in another tab), what is on screen is stale.
  const madeFor = useRef(client.id);
  useEffect(() => {
    if (madeFor.current !== client.id) navigation.reload();
  }, [client.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearching(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function endSession() {
    await signOut().catch(() => undefined);
    navigation.go(signInUrl);
  }

  const sidebar = (small: boolean) => (
    <Sidebar
      appName={appName(app)}
      link={link}
      sections={sections}
      pinned={pinned}
      selected={selected}
      openKeys={groups.filter((key) => !closedGroups.includes(key))}
      onOpenChange={(open) =>
        setClosedGroups(groups.filter((key) => !open.includes(key)))
      }
      collapsed={!small && collapsed}
      account={account}
      profileUrl={profileUrl}
      branding={branding}
      extra={sidebarExtra}
      onNavigate={() => setNavOpen(false)}
      onSignOut={() => void endSession()}
    />
  );

  const accountMenu = (
    <Dropdown
      trigger={["click"]}
      placement="bottomRight"
      menu={{
        items: [
          {
            key: "who",
            disabled: true,
            label: (
              <div className="py-1">
                <div className="font-medium text-gray-900">{account.name}</div>
                <div className="text-xs text-gray-500">{account.email}</div>
                {isClientAdmin(client) ? (
                  <div className="mt-1 text-[11px] font-semibold tracking-wide text-primary uppercase">
                    Client admin
                  </div>
                ) : null}
              </div>
            ),
          },
          { type: "divider" },
          ...accountItems.map(({ key, label, href, icon }) => ({
            key,
            icon,
            label: (
              <ShellLink as={link} href={href}>
                {label}
              </ShellLink>
            ),
          })),
          {
            key: "profile",
            icon: <UserOutlined />,
            label: (
              <ShellLink as={link} href={profileUrl}>
                My profile
              </ShellLink>
            ),
          },
          {
            key: "out",
            icon: <LogoutOutlined />,
            label: "Sign out",
            onClick: () => void endSession(),
          },
        ],
      }}
    >
      <button
        type="button"
        aria-label="Account menu"
        className="flex cursor-pointer items-center rounded-full border-0 bg-transparent p-1 transition-colors hover:bg-gray-100"
      >
        <Avatar
          size={32}
          className="bg-primary/15! font-semibold text-primary!"
        >
          {initialsOf(account.name)}
        </Avatar>
      </button>
    </Dropdown>
  );

  return (
    <Layout
      className="min-h-dvh"
      {...{ [CLIENT_ATTRIBUTE]: client.id, [SIGN_IN_ATTRIBUTE]: signInUrl }}
    >
      {/* On wide screens the sidebar is always there; on small ones the same menu opens as a drawer. */}
      <Sider
        theme="light"
        width={252}
        collapsed={collapsed}
        collapsedWidth={88}
        trigger={null}
        className="sticky! top-0 h-dvh! self-start overflow-hidden border-r border-gray-100 max-lg:hidden! [&>.ant-layout-sider-children]:h-full"
      >
        {sidebar(false)}
      </Sider>
      <Drawer
        placement="left"
        size={290}
        open={navOpen}
        onClose={() => setNavOpen(false)}
        rootClassName="lg:hidden!"
        classNames={{ body: "p-0!" }}
      >
        {sidebar(true)}
      </Drawer>
      <CommandPalette
        sections={sections}
        open={searching}
        onClose={() => setSearching(false)}
        onNavigate={onNavigate}
      />
      <Layout className="min-h-dvh min-w-0">
        <Header className="cp-header sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-gray-100 px-3! sm:gap-3 sm:px-6!">
          <div className="flex min-w-0 items-center gap-2">
            <Button
              className="lg:hidden!"
              type="text"
              aria-label="Open menu"
              icon={<MenuOutlined />}
              onClick={() => setNavOpen(true)}
            />
            <Button
              className="max-lg:hidden!"
              type="text"
              aria-label={collapsed ? "Expand menu" : "Collapse menu"}
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed(!collapsed)}
            />
            {/* Where they are, and for which client. A phone has room for one: the client, when they have several (the page has a heading of its own). */}
            <div className="min-w-0 truncate text-[13px] font-medium text-gray-500">
              {current?.section.title ? (
                <span className="max-sm:hidden">
                  {current.section.title} /{" "}
                </span>
              ) : null}
              <span
                className={`font-semibold text-gray-900 ${clients.length > 1 ? "max-sm:hidden" : ""}`}
              >
                {current?.page.label ?? title ?? appName(app)}
              </span>
              <span
                title={client.name}
                className={clients.length > 1 ? "" : "max-md:hidden"}
              >
                <span className="max-sm:hidden"> · </span>
                <span data-shell-client-name>{client.name}</span>
              </span>
            </div>
            {selected ? (
              <Tooltip
                title={
                  isPinned
                    ? "Unpin this page"
                    : "Pin this page to the top of the menu"
                }
              >
                <Button
                  className="max-sm:hidden!"
                  size="small"
                  type="text"
                  aria-label={isPinned ? "Unpin page" : "Pin page"}
                  aria-pressed={isPinned}
                  icon={
                    isPinned ? (
                      <StarFilled className="text-amber-500!" />
                    ) : (
                      <StarOutlined />
                    )
                  }
                  onClick={() =>
                    setPins(
                      isPinned
                        ? pins.filter((path) => path !== selected)
                        : [...pins, selected],
                    )
                  }
                />
              </Tooltip>
            ) : null}
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <button
              type="button"
              className="cp-search max-md:hidden!"
              onClick={() => setSearching(true)}
            >
              <SearchOutlined />
              <span>Search pages</span>
              <kbd>Ctrl K</kbd>
            </button>
            <Button
              className={`md:hidden! ${clients.length > 1 ? "max-sm:hidden!" : ""}`}
              type="text"
              aria-label="Search pages"
              icon={<SearchOutlined />}
              onClick={() => setSearching(true)}
            />
            <div className="cp-header-actions">
              <ClientSwitcher view={view} current={app} />
              <AppSwitcher view={view} current={app} />
              <ThemePicker />
              {headerExtra}
            </div>
            {accountMenu}
          </div>
        </Header>
        <Content className="flex-1 p-3 sm:p-6">{children}</Content>
      </Layout>
    </Layout>
  );
}
