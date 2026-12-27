import { canOpen } from "@/lib/access";
import { requireView } from "@/server/page";
import { PropertiesView } from "./properties-view";

export default async function PropertiesPage() {
  await requireView(canOpen.properties);
  return <PropertiesView />;
}
