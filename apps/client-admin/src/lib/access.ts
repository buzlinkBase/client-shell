import {
  DIRECTORY_MANAGE,
  PROPERTIES_MANAGE,
  SETUP_PERMISSIONS,
  holds,
  isClientAdmin,
} from "@onepunch/client-core/permissions";
import type { CurrentClient } from "@onepunch/client-core/types";

export type Holder = Pick<CurrentClient, "roles" | "permissions">;

/**
 * Who may open each setup page. The pages and the menu both ask here. Kept apart from the menu because the pages run on the server,
 * where the menu's icons can't be loaded.
 */
export const canOpen = {
  properties: (client: Holder) => holds(client, PROPERTIES_MANAGE),
  directory: (client: Holder) => holds(client, DIRECTORY_MANAGE),
  users: (client: Holder) => holds(client, SETUP_PERMISSIONS.usersView),
  roles: (client: Holder) =>
    holds(client, SETUP_PERMISSIONS.rolesManage) ||
    holds(client, SETUP_PERMISSIONS.usersAssignRoles),
  activity: (client: Holder) => isClientAdmin(client),
};
