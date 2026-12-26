"use client";

import { RightOutlined } from "@ant-design/icons";
import { Empty } from "antd";
import Link from "next/link";
import type { ReactNode } from "react";
import type { ShellView } from "@onepunch/client-core/types";
import { PageHeader } from "@onepunch/client-ui/components/page-header";
import { APP_ICONS } from "@onepunch/client-ui/shell/app-switcher";
import { navSections } from "@/lib/navigation";

const TILE =
  "cp-card flex items-center gap-4 p-4 text-inherit no-underline transition-colors hover:border-(--border-hover)! sm:p-5";

function TileText({
  icon,
  title,
  note,
}: {
  icon: ReactNode;
  title: string;
  note?: string;
}) {
  return (
    <>
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-xl text-primary">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-gray-900">{title}</span>
        {note ? (
          <span className="block text-sm text-gray-500">{note}</span>
        ) : null}
      </span>
      <RightOutlined className="text-gray-400" />
    </>
  );
}

const SETUP_NOTES: Record<string, string> = {
  "/users": "Invite people and choose their roles",
  "/roles": "What each role may see and do",
  "/activity": "Who changed which user or role",
};

/** The apps to choose from, then the setup pages this person may open. */
export function HomeView({ view }: { view: ShellView }) {
  const apps = view.apps.filter((app) => app.key !== "admin");
  const setup =
    navSections(view.client).find((section) => section.key === "setup")
      ?.pages ?? [];

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={`Welcome, ${view.account.name}`}
        description={`You are working in ${view.client.name}.`}
      />

      <h2 className="mt-0 mb-3 text-base font-semibold text-gray-900">Apps</h2>
      {apps.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {apps.map((app) => (
            <a key={app.key} href={`${app.url}/`} className={TILE}>
              <TileText
                icon={APP_ICONS[app.key]}
                title={app.name}
                note={app.description}
              />
            </a>
          ))}
        </div>
      ) : (
        <div className="cp-card p-6">
          <Empty description="No app is open to you at this client yet. Ask your client admin for a role." />
        </div>
      )}

      {setup.length > 0 ? (
        <>
          <h2 className="mt-8 mb-3 text-base font-semibold text-gray-900">
            Setup
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {setup.map((page) => (
              <Link key={page.path} href={page.path} className={TILE}>
                <TileText
                  icon={page.icon}
                  title={page.label}
                  note={SETUP_NOTES[page.path]}
                />
              </Link>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
