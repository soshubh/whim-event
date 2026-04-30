import { NoEventsPanel, WorkspaceShell } from "@/app/components/workspace-shell";
import { WorkspacePrefetch } from "@/app/components/workspace-prefetch";
import { getWorkspaceContext } from "@/lib/workspace";

export const dynamic = "force-dynamic";

type EventLayoutProps = {
  children: React.ReactNode;
  params: Promise<{
    eventSlug: string;
  }>;
};

export default async function EventLayout({ children, params }: EventLayoutProps) {
  const { eventSlug } = await params;
  const { user, userEvents, activeEvent } = await getWorkspaceContext(`/events/${eventSlug}`, eventSlug);

  if (!activeEvent) {
    return <NoEventsPanel returnTo="/" />;
  }

  return (
    <WorkspaceShell
      activeEvent={activeEvent}
      userEmail={user.email || ""}
      userEvents={userEvents}
    >
      <WorkspacePrefetch eventSlug={activeEvent.slug} />
      {children}
    </WorkspaceShell>
  );
}
