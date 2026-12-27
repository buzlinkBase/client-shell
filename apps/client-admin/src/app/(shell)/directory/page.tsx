import { canOpen } from "@/lib/access";
import { requireView } from "@/server/page";
import { DirectoryView } from "./directory-view";

export default async function DirectoryPage() {
  await requireView(canOpen.directory);
  return <DirectoryView />;
}
