import type { Invitation, Member, RoleRef } from "./types";

export type PersonStatus = "active" | "invited" | "inactive";

/** A row of the Users page: someone who has joined, or someone who was invited and hasn't yet. */
export interface Person {
  id: string;
  /** Null until they join. */
  userId: string | null;
  name: string;
  email: string;
  status: PersonStatus;
  roles: RoleRef[];
  propertyIds: string[];
}

export function peopleOf(
  members: readonly Member[],
  invitations: readonly Invitation[],
  roleNames: ReadonlyMap<string, string>,
): Person[] {
  return [
    ...members.map((member): Person => ({
      id: member.membershipId,
      userId: member.userId,
      name: member.fullName || member.email || "Unnamed user",
      email: member.email ?? "",
      status: member.ownStatus === "Active" ? "active" : "inactive",
      roles: member.roles,
      propertyIds: member.propertyIds ?? [],
    })),
    ...invitations.map((invitation): Person => ({
      id: invitation.id,
      userId: null,
      name: invitation.name || invitation.email,
      email: invitation.email,
      status: "invited",
      propertyIds: [],
      roles: invitation.roleIds.map((id) => ({
        id,
        name: roleNames.get(id) ?? "Unknown role",
      })),
    })),
  ].sort((a, b) => a.name.localeCompare(b.name));
}
