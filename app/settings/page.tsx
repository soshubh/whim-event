import { NoEventsPanel } from "@/app/components/workspace-shell";
import { getWorkspaceContext } from "@/lib/workspace";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { activeEvent } = await getWorkspaceContext("/settings", undefined);

  if (!activeEvent) {
    return <NoEventsPanel returnTo="/settings" />;
  }

  redirect(`/events/${activeEvent.slug}/settings`);
}
