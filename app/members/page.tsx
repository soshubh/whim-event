import { NoEventsPanel } from "@/app/components/workspace-shell";
import { getWorkspaceContext } from "@/lib/workspace";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function MembersPage() {
  const { activeEvent } = await getWorkspaceContext("/members", undefined);

  if (!activeEvent) {
    return <NoEventsPanel returnTo="/members" />;
  }

  redirect(`/events/${activeEvent.slug}/members`);
}
