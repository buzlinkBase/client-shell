"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { request } from "@onepunch/client-core/browser/shell-client";
import type {
  ActivityPage,
  Invitation,
  Member,
  Permission,
  PortalActivityKind,
  PortalActivityPage,
  Role,
} from "./types";

const api = <T>(path: string, method = "GET", json?: unknown) =>
  request<T>(`/api/client/${path}`, { method, json });

export const useMembers = () =>
  useQuery({ queryKey: ["members"], queryFn: () => api<Member[]>("members") });
export const useInvitations = () =>
  useQuery({
    queryKey: ["invitations"],
    queryFn: () => api<Invitation[]>("invitations"),
  });
export const useRoles = (enabled = true) =>
  useQuery({
    queryKey: ["roles"],
    queryFn: () => api<Role[]>("roles"),
    enabled,
  });
export const usePermissions = () =>
  useQuery({
    queryKey: ["permissions"],
    queryFn: () => api<Permission[]>("roles/permissions"),
  });

export const useActivity = (page: number, pageSize: number) =>
  useQuery({
    queryKey: ["activity", page, pageSize],
    queryFn: () =>
      api<ActivityPage>(`activity?page=${page}&pageSize=${pageSize}`),
    placeholderData: keepPreviousData,
  });

export interface PortalActivityFilters {
  from: string;
  to: string;
  kind?: PortalActivityKind;
  search?: string;
  page: number;
  pageSize: number;
}

export const usePortalActivity = (filters: PortalActivityFilters) =>
  useQuery({
    queryKey: ["portal-activity", filters],
    queryFn: () => {
      const query = new URLSearchParams();
      for (const [name, value] of Object.entries(filters))
        if (value !== undefined) query.set(name, String(value));
      return request<PortalActivityPage>(`/api/portal-activity?${query}`);
    },
    placeholderData: keepPreviousData,
  });

/** A change to the client's people or roles; what is on screen is read again afterwards. */
function useChange<T>(change: (input: T) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: change,
    // Also after a failure: it often means the list on screen was out of date.
    onSettled: () => queryClient.invalidateQueries(),
  });
}

export interface InviteInput {
  email: string;
  fullName: string;
  roleIds: string[];
}

export const useInvite = () =>
  useChange((input: InviteInput) => api("invitations", "POST", input));
export const useResendInvitation = () =>
  useChange((id: string) => api(`invitations/${id}/resend`, "POST"));
export const useRevokeInvitation = () =>
  useChange((id: string) => api(`invitations/${id}/revoke`, "POST"));
export const useSetRoles = () =>
  useChange(({ id, roleIds }: { id: string; roleIds: string[] }) =>
    api(`members/${id}/roles`, "PUT", { roleIds }),
  );
export const useSetStatus = () =>
  useChange(({ id, active }: { id: string; active: boolean }) =>
    api(`members/${id}/status`, "PATCH", {
      status: active ? "Active" : "Inactive",
    }),
  );
export const useRemoveMember = () =>
  useChange((id: string) => api(`members/${id}`, "DELETE"));
export const useResetPassword = () =>
  useChange((id: string) => api(`members/${id}/reset-password`, "POST"));

export interface RoleInput {
  name: string;
  description: string;
  permissionIds: string[];
}

export const useSaveRole = () =>
  useChange(({ id, ...role }: RoleInput & { id?: string }) =>
    id ? api(`roles/${id}`, "PUT", role) : api("roles", "POST", role),
  );
export const useDeleteRole = () =>
  useChange((id: string) => api(`roles/${id}`, "DELETE"));
