import { NoEventsPanel } from "@/app/components/workspace-shell";
import { getWorkspaceContext } from "@/lib/workspace";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function WebhooksPage() {
  const { activeEvent } = await getWorkspaceContext("/webhooks", undefined);

  if (!activeEvent) {
    return <NoEventsPanel returnTo="/webhooks" />;
  }

  redirect(`/events/${activeEvent.slug}/webhooks`);
}
