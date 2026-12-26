/** Permissions Client Admin's own pages check. The APIs enforce them; the pages only decide what to show. */
export const SETUP_PERMISSIONS = {
  usersView: "clientportal:Users:View",
  usersInvite: "clientportal:Users:Invite",
  usersAssignRoles: "clientportal:Users:AssignRoles",
  usersManage: "clientportal:Users:Manage",
  rolesManage: "clientportal:Roles:Manage",
} as const;

/** The built-in role that holds everything at a client. */
export const CLIENT_ADMIN_ROLE = "Client Admin";

export const holds = (
  client: { permissions: readonly string[] },
  permission: string,
) => client.permissions.includes(permission);

export const isClientAdmin = (client: { roles: readonly string[] }) =>
  client.roles.includes(CLIENT_ADMIN_ROLE);
