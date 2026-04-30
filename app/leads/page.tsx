import { NoEventsPanel } from "@/app/components/workspace-shell";
import { getWorkspaceContext } from "@/lib/workspace";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function LeadsPage() {
  const { activeEvent } = await getWorkspaceContext("/leads", undefined);

  if (!activeEvent) {
    return <NoEventsPanel returnTo="/leads" />;
  }

  redirect(`/events/${activeEvent.slug}/leads`);
}
