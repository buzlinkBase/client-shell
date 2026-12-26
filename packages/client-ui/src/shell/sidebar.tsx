import { LogoutOutlined, PushpinFilled } from "@ant-design/icons";
import { Button, Menu, Tooltip, type MenuProps } from "antd";
import type { ReactNode } from "react";
import type { Account, BrandingView } from "@onepunch/client-core/types";
import { BrandMark } from "./logo";
import {
  ShellLink,
  initialsOf,
  type LinkComponent,
  type NavPage,
  type NavSection,
} from "./navigation";

/** The company's badge, as in the HRIS side menu: its short name, else the initials of the first two words of its name. */
function companyBadge({ name, shortName }: BrandingView): string {
  const words = name.trim().split(/\s+/).slice(0, 2);
  return (
    shortName || words.map((word) => word[0]?.toUpperCase() ?? "").join("")
  );
}

/** Smaller text for a longer short name, so it still fits the badge. */
const BADGE_TEXT: Record<number, string> = { 3: "text-sm", 4: "text-xs" };

interface SidebarProps {
  appName: string;
  link: LinkComponent;
  sections: readonly NavSection[];
  pinned: readonly NavPage[];
  selected: string;
  openKeys: string[];
  onOpenChange: (keys: string[]) => void;
  collapsed?: boolean;
  account: Account;
  profileUrl: string;
  branding: BrandingView | null;
  extra?: ReactNode;
  onNavigate: () => void;
  onSignOut: () => void;
}

/** The company card, the grouped menu, then the person signed in. Used by the fixed sidebar and the small-screen drawer. */
export function Sidebar(props: SidebarProps) {
  const {
    appName,
    link,
    sections,
    pinned,
    selected,
    openKeys,
    onOpenChange,
    collapsed = false,
  } = props;
  const { account, profileUrl, branding, extra, onNavigate, onSignOut } = props;
  const Link = link;

  type Item = NonNullable<MenuProps["items"]>[number];
  const item = (page: NavPage, prefix = ""): Item => ({
    key: `${prefix}${page.path}`,
    icon: page.icon,
    label: (
      <Link href={page.path} onClick={onNavigate}>
        {page.label}
      </Link>
    ),
  });

  const items: Item[] = [
    ...(pinned.length > 0
      ? [
          {
            key: "pinned",
            type: "group" as const,
            label: collapsed ? <PushpinFilled aria-label="Pinned" /> : "Pinned",
            children: pinned.map((page) => item(page, "pinned:")),
          },
          { key: "pinned-end", type: "divider" as const },
        ]
      : []),
    // A group with a single page is just that page.
    ...sections.flatMap((s): Item[] =>
      s.title === null || s.pages.length === 1
        ? s.pages.map((page) => item(page))
        : [
            {
              key: s.key,
              icon: s.icon,
              label: s.title,
              children: s.pages.map((page) => item(page)),
            },
          ],
    ),
  ];

  const name = branding?.name ?? appName;
  const badge = branding ? companyBadge(branding) : null;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <Link
        href="/"
        onClick={onNavigate}
        aria-label="Go to the first page"
        className="brand-chip m-3 flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[#fff]! no-underline shadow-sm"
      >
        {badge ? (
          <span
            title={name}
            className={`flex h-8 min-w-8 shrink-0 items-center justify-center rounded-lg border border-white/30 bg-white/20 px-1 font-semibold ${BADGE_TEXT[badge.length] ?? "text-base"}`}
          >
            {badge}
          </span>
        ) : (
          <BrandMark className="size-8 shrink-0" />
        )}
        {collapsed ? null : (
          <span className="min-w-0 leading-tight">
            <span
              title={name}
              className="line-clamp-2 text-sm font-semibold tracking-wide wrap-break-word"
            >
              {name}
            </span>
            {branding ? (
              <span className="block truncate text-[10px] tracking-[0.16em] text-[#fff]/85 uppercase">
                {appName}
              </span>
            ) : null}
          </span>
        )}
      </Link>

      <nav
        aria-label="Main"
        className="cp-scroll min-h-0 flex-1 overflow-y-auto"
      >
        <Menu
          mode="inline"
          inlineIndent={16}
          className="border-e-0!"
          items={items}
          selectedKeys={[selected, `pinned:${selected}`]}
          {...(collapsed ? {} : { openKeys, onOpenChange })}
        />
      </nav>

      <div className="shrink-0">
        {collapsed ? null : extra}
        <div className="border-t border-gray-100 p-3">
          <div
            className={
              collapsed
                ? "flex flex-col items-center gap-2"
                : "flex items-center gap-2 rounded-2xl border border-gray-100 p-2"
            }
          >
            <ShellLink
              as={link}
              href={profileUrl}
              onClick={onNavigate}
              aria-label="My profile"
              className="side-avatar"
            >
              {initialsOf(account.name)}
            </ShellLink>
            {collapsed ? null : (
              <ShellLink
                as={link}
                href={profileUrl}
                onClick={onNavigate}
                className="min-w-0 flex-1 leading-tight text-inherit no-underline"
              >
                <span className="block truncate text-xs font-semibold text-gray-900">
                  {account.name}
                </span>
                <span className="block truncate text-[10px] text-gray-500">
                  My profile
                </span>
              </ShellLink>
            )}
            <Tooltip title="Sign out" placement="right">
              <Button
                size="small"
                aria-label="Sign out"
                icon={<LogoutOutlined />}
                onClick={onSignOut}
              />
            </Tooltip>
          </div>
        </div>
      </div>
    </div>
  );
}
