import { requireView } from "@/server/page";
import { ProfileView } from "./profile-view";

export default async function ProfilePage() {
  const { account, client } = await requireView();
  return (
    <ProfileView
      account={account}
      clientName={client.name}
      roles={client.roles}
    />
  );
}
