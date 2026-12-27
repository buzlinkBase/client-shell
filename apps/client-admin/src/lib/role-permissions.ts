import { appName } from "@onepunch/client-core/apps/apps";
import { SETUP_PERMISSIONS } from "@onepunch/client-core/permissions";
import type { Permission } from "./types";

const SETUP_CODES = new Set<string>(Object.values(SETUP_PERMISSIONS));

/** The app a permission is for. Managing users and roles is Client Admin's, although its codes carry the portal's name. */
export const appKeyOf = (permission: Permission) =>
  SETUP_CODES.has(permission.code) ? "admin" : permission.product;

/** "SignOff" -> "Sign off". */
export function wordsOf(action: string): string {
  const words = action.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export interface PermissionGroup {
  key: string;
  app: string;
  features: { name: string; permissions: Permission[] }[];
}

const APP_ORDER = ["admin", "clientportal", "patrol"];
/** Seeing comes first, then making and changing, then removing. What isn't listed follows. */
const ACTION_ORDER = ["View", "Create", "Edit", "Delete"];

const actionPlace = ({ action }: Permission) =>
  ACTION_ORDER.includes(action)
    ? ACTION_ORDER.indexOf(action)
    : ACTION_ORDER.length;

/** Permissions by app, then by what they are about. */
export function groupPermissions(
  permissions: readonly Permission[],
): PermissionGroup[] {
  const groups = new Map<string, Map<string, Permission[]>>();
  for (const permission of permissions) {
    const key = appKeyOf(permission);
    const features = groups.get(key) ?? new Map<string, Permission[]>();
    features.set(permission.feature, [
      ...(features.get(permission.feature) ?? []),
      permission,
    ]);
    groups.set(key, features);
  }
  const place = (key: string) =>
    APP_ORDER.includes(key) ? APP_ORDER.indexOf(key) : APP_ORDER.length;
  return [...groups]
    .sort(([a], [b]) => place(a) - place(b))
    .map(([key, features]) => ({
      key,
      app: appName(key),
      features: [...features].map(([name, list]) => ({
        name,
        permissions: list.sort((a, b) => actionPlace(a) - actionPlace(b)),
      })),
    }));
}

/** The features whose app, name or actions hold every word searched for. */
export function searchGroups(
  groups: readonly PermissionGroup[],
  query: string,
): PermissionGroup[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return groups
    .map((group) => ({
      ...group,
      features: group.features.filter((feature) => {
        const text = [
          group.app,
          feature.name,
          ...feature.permissions.map((p) => wordsOf(p.action)),
        ]
          .join(" ")
          .toLowerCase();
        return words.every((word) => text.includes(word));
      }),
    }))
    .filter((group) => group.features.length > 0);
}

/** `chosen` with `ids` added or taken away. */
export function withIds(
  chosen: readonly string[],
  ids: readonly string[],
  on: boolean,
): string[] {
  const next = new Set(chosen);
  for (const id of ids) {
    if (on) next.add(id);
    else next.delete(id);
  }
  return [...next];
}

/**
 * The ids to save. A role may hold permissions of an app that isn't shown (switched off for now): those stay, or saving a new name would
 * quietly take them away.
 */
export function idsToSave(
  chosen: readonly string[],
  held: readonly Permission[],
  shown: readonly Permission[],
): string[] {
  const visible = new Set(shown.map((permission) => permission.id));
  return [
    ...new Set([
      ...chosen.filter((id) => visible.has(id)),
      ...held.map((p) => p.id).filter((id) => !visible.has(id)),
    ]),
  ];
}
