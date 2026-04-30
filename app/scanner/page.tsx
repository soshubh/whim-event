import { NoEventsPanel } from "@/app/components/workspace-shell";
import { getWorkspaceContext } from "@/lib/workspace";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function ScannerPage() {
  const { activeEvent } = await getWorkspaceContext("/scanner", undefined);

  if (!activeEvent) {
    return <NoEventsPanel returnTo="/scanner" />;
  }

  redirect(`/events/${activeEvent.slug}/scanner`);
}
