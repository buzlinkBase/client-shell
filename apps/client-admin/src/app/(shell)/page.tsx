import { requireView } from "@/server/page";
import { HomeView } from "./home-view";

export default async function HomePage() {
  return <HomeView view={await requireView()} />;
}
