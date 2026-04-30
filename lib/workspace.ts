import { getUserEvents, requireUser } from "@/lib/authz";
import { cache } from "react";

const getWorkspaceContextCached = cache(async (nextPath: string, selectedEventSlug?: string) => {
  const user = await requireUser(nextPath);
  const userEvents = await getUserEvents(user);
  const activeEvent = userEvents.find((event) => event.slug === selectedEventSlug) ?? userEvents[0] ?? null;

  return {
    user,
    userEvents,
    activeEvent,
  };
});

export async function getWorkspaceContext(nextPath: string, selectedEventSlug?: string) {
  return getWorkspaceContextCached(nextPath, selectedEventSlug);
}
