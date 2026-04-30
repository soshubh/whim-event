import { createEventAction } from "@/app/actions/event-actions";
import type { EventRole } from "@/lib/authz";
import { WorkspaceSidebar } from "@/app/components/workspace-sidebar";
import { WorkspaceTopbar } from "@/app/components/workspace-topbar";
import type { ReactNode } from "react";

type UserEvent = {
  id: string;
  name: string;
  slug: string;
  role: EventRole;
};

export function NoEventsPanel({ returnTo = "/" }: { returnTo?: string }) {
  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <div className="auth-copy">
          <p className="eyebrow">Workspace setup</p>
          <h1>You do not have an event yet.</h1>
          <p>Create your own event workspace now, or wait for an owner to invite your email.</p>
        </div>
        <form action={createEventAction} className="auth-form">
          <input name="returnTo" type="hidden" value={returnTo} />
          <label className="field">
            <span>Event name</span>
            <input
              autoComplete="off"
              name="eventName"
              placeholder="Founders Meetup 2026"
              required
              type="text"
            />
          </label>
          <button className="button button-primary" type="submit">
            Create event
          </button>
        </form>
        <a className="button button-secondary" href="/logout">Sign out</a>
      </section>
    </main>
  );
}

export function WorkspaceShell({
  activeEvent,
  children,
  userEmail,
  userEvents,
}: {
  activeEvent: UserEvent;
  children: ReactNode;
  userEmail: string;
  userEvents: UserEvent[];
}) {
  return (
    <main className="app-shell">
      <WorkspaceSidebar activeEvent={activeEvent} />

      <div className="workspace">
        <WorkspaceTopbar activeEvent={activeEvent} userEmail={userEmail} userEvents={userEvents} />

        {children}
      </div>
    </main>
  );
}
