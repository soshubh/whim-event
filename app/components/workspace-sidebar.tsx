import type { EventRole } from "@/lib/authz";
import { WorkspaceNav } from "@/app/components/workspace-nav";

type UserEvent = {
  id: string;
  name: string;
  slug: string;
  role: EventRole;
};

export function WorkspaceSidebar({
  activeEvent,
}: {
  activeEvent: UserEvent;
}) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark">EH</span>
        <div>
          <strong>EventHook</strong>
          <p>Webhook event ops</p>
        </div>
      </div>

      <WorkspaceNav eventSlug={activeEvent.slug} />

      <div className="sidebar-note">
        <span>Database</span>
        <strong>Supabase Postgres</strong>
        <p>Best free start for relational events, roles, logs, and JSON payloads.</p>
      </div>
    </aside>
  );
}
