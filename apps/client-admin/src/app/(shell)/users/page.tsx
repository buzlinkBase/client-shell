import { canOpen } from "@/lib/access";
import { requireView } from "@/server/page";
import { UsersView } from "./users-view";

export default async function UsersPage() {
  const { account, client } = await requireView(canOpen.users);
  return <UsersView accountId={account.id} permissions={client.permissions} />;
}
