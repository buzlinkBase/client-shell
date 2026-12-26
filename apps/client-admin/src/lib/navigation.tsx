import {
  AppstoreOutlined,
  HistoryOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import {
  SETUP_PERMISSIONS,
  holds,
  isClientAdmin,
} from "@onepunch/client-core/permissions";
import type { CurrentClient } from "@onepunch/client-core/types";
import type { NavSection } from "@onepunch/client-ui/shell/navigation";

type Holder = Pick<CurrentClient, "roles" | "permissions">;

/** Who may open each setup page. The pages and the menu both ask here. */
export const canOpen = {
  users: (client: Holder) => holds(client, SETUP_PERMISSIONS.usersView),
  roles: (client: Holder) =>
    holds(client, SETUP_PERMISSIONS.rolesManage) ||
    holds(client, SETUP_PERMISSIONS.usersAssignRoles),
  activity: (client: Holder) => isClientAdmin(client),
};

export function navSections(client: Holder): NavSection[] {
  const setup = [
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
