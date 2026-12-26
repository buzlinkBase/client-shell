import { SETUP_PERMISSIONS, holds } from "@onepunch/client-core/permissions";
import { canOpen } from "@/lib/navigation";
import { requireView } from "@/server/page";
import { RolesView } from "./roles-view";

export default async function RolesPage() {
  const { client, apps } = await requireView(canOpen.roles);
  return (
    <RolesView
      canEdit={holds(client, SETUP_PERMISSIONS.rolesManage)}
      held={client.permissions}
      apps={apps.map((app) => app.key)}
    />
  );
}
