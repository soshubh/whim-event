"use client";

import { switchEventAction } from "@/app/actions/event-actions";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";

type NavItem = {
  label: string;
  segment: string | null;
};

const NAV_ITEMS: NavItem[] = [
  { label: "Overview", segment: null },
  { label: "Webhooks", segment: "webhooks" },
  { label: "Leads", segment: "leads" },
  { label: "Scanner", segment: "scanner" },
  { label: "Members", segment: "members" },
  { label: "Settings", segment: "settings" },
];

type UserEvent = {
  id: string;
  name: string;
  slug: string;
};

export function WorkspaceNav({ eventSlug }: { eventSlug: string }) {
  const segment = useSelectedLayoutSegment();

  return (
    <nav className="nav-list" aria-label="Primary">
      {NAV_ITEMS.map((item) => (
        <Link
          className={segmentMatches(segment, item.segment) ? "active" : ""}
          href={buildEventHref(eventSlug, item.segment)}
          key={item.label}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

export function EventSwitcher({
  activeEventSlug,
  userEvents,
}: {
  activeEventSlug: string;
  userEvents: UserEvent[];
}) {
  const segment = useSelectedLayoutSegment();

  return (
    <form action={switchEventAction} className="topbar-switcher">
      <input name="returnTo" type="hidden" value={segment ? `/${segment}` : "/"} />
      <select className="event-switcher" defaultValue={activeEventSlug} name="event">
        {userEvents.map((event) => (
          <option key={event.id} value={event.slug}>
            {event.name}
          </option>
        ))}
      </select>
      <button className="button button-ghost" type="submit">
        Open
      </button>
    </form>
  );
}

function buildEventHref(eventSlug: string, segment: string | null) {
  return segment ? `/events/${eventSlug}/${segment}` : `/events/${eventSlug}`;
}

function segmentMatches(currentSegment: string | null, navSegment: string | null) {
  return currentSegment === navSegment;
}
