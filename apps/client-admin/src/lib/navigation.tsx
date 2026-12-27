"use client";

import {
  AppstoreOutlined,
  BankOutlined,
  ContactsOutlined,
  HistoryOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import type { NavSection } from "@onepunch/client-ui/shell/navigation";
import { canOpen, type Holder } from "./access";

export function navSections(client: Holder): NavSection[] {
  const setup = [
    {
      path: "/properties",
      label: "Properties",
      icon: <BankOutlined />,
      show: canOpen.properties(client),
    },
    {
      path: "/directory",
      label: "Directory",
      icon: <ContactsOutlined />,
      show: canOpen.directory(client),
    },
    {
      path: "/users",
      label: "Users",
      icon: <TeamOutlined />,
      show: canOpen.users(client),
    },
    {
      path: "/roles",
      label: "Roles",
      icon: <SafetyCertificateOutlined />,
      show: canOpen.roles(client),
    },
    {
      path: "/activity",
      label: "Activity log",
      icon: <HistoryOutlined />,
      show: canOpen.activity(client),
    },
  ];
  return [
    {
      key: "main",
      title: null,
      icon: <AppstoreOutlined />,
      pages: [{ path: "/", label: "Home", icon: <AppstoreOutlined /> }],
    },
    {
      key: "setup",
      title: "Setup",
      icon: <SettingOutlined />,
      pages: setup
        .filter((page) => page.show)
        .map(({ path, label, icon }) => ({ path, label, icon })),
    },
  ].filter((section) => section.pages.length > 0);
}
