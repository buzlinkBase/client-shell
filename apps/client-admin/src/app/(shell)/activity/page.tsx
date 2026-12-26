import { canOpen } from "@/lib/navigation";
import { requireView } from "@/server/page";
import { ActivityView } from "./activity-view";

export default async function ActivityPage() {
  const { apps } = await requireView(canOpen.activity);
  return (
    <ActivityView hasPortal={apps.some((app) => app.key === "clientportal")} />
  );
}
