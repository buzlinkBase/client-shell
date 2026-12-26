export interface RoleRef {
  id: string;
  name: string;
}

export interface Member {
  membershipId: string;
  userId: string;
  fullName: string | null;
  email: string | null;
  /** "Active", or why not. Also inactive while the client itself is off. */
  status: string;
  /** Their own switch, whatever the client's. */
  ownStatus: string;
  roles: RoleRef[];
}

export interface Invitation {
  id: string;
  email: string;
  name: string | null;
  roleIds: string[];
  expiresAtUtc: string;
  sentAtUtc: string;
}

export interface Permission {
  id: string;
  module: string;
  feature: string;
  action: string;
  code: string;
  /** The app it belongs to. */
  product: string;
}

export interface Role {
  id: string;
  name: string;
  description: string;
  isSystemRole: boolean;
  permissions: Permission[];
}

export interface ActivityPage {
  items: {
    id: string;
    occurredAtUtc: string;
    description: string;
    actorName: string | null;
  }[];
  total: number;
  page: number;
  pageSize: number;
}

export type PortalActivityKind = "changes" | "access" | "views";

/** One entry of the Client Portal's activity log. */
export interface PortalActivityEntry {
  id: string;
  /** CREATE, UPDATE, DELETE, LOGIN, LOGOUT, VIEW, EXPORT, ... */
  action: string;
  area: string;
  userName: string | null;
  description: string;
  timestamp: string;
  status: "SUCCESS" | "FAILED";
  ipAddress: string | null;
  kind: PortalActivityKind;
  changes: {
    property: string;
    oldValue: string | null;
    newValue: string | null;
  }[];
}

export interface PortalActivityPage {
  items: PortalActivityEntry[];
  total: number;
  page: number;
  pageSize: number;
}

export interface InvitePreview {
  email: string;
  name: string | null;
  clientName: string;
  companyName: string;
  valid: boolean;
  accountExists: boolean;
}
