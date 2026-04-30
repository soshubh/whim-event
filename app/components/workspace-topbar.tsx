import { EventSwitcher } from "@/app/components/workspace-nav";
import { Button } from "@/app/components/ui";
import type { EventRole } from "@/lib/authz";

type UserEvent = {
  id: string;
  name: string;
  slug: string;
  role: EventRole;
};

export function WorkspaceTopbar({
  activeEvent,
  userEmail,
  userEvents,
}: {
  activeEvent: UserEvent;
  userEmail: string;
  userEvents: UserEvent[];
}) {
  return (
    <header className="topbar">
      <div className="topbar-copy">
        <p className="eyebrow">Event workspace</p>
        <h1>{activeEvent.name}</h1>
        <p className="topbar-meta">
          Signed in as {userEmail} · {activeEvent.role}
        </p>
      </div>
      <div className="topbar-actions">
        {userEvents.length > 1 ? (
          <EventSwitcher activeEventSlug={activeEvent.slug} userEvents={userEvents} />
        ) : null}
        <div className="topbar-action-group">
          <a className="button button-ghost" href="/logout">
            Sign out
          </a>
          <Button variant="secondary">Invite member</Button>
          <Button>Create webhook</Button>
        </div>
      </div>
    </header>
  );
}
