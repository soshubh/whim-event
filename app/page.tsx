import { NoEventsPanel } from "./components/workspace-shell";
import { getWorkspaceContext } from "@/lib/workspace";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { activeEvent } = await getWorkspaceContext("/", undefined);

  if (!activeEvent) {
    return <NoEventsPanel returnTo="/" />;
  }

  redirect(`/events/${activeEvent.slug}`);
}
