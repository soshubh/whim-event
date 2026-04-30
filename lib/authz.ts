import type { User } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type EventRole = "owner" | "admin" | "moderator" | "viewer";

const SEED_EVENT_SLUG = "founders-meetup-2026";

export async function requireUser(nextPath: string) {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user?.email) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }

  await ensureUserBootstrap(user);
  return user;
}

export async function ensureUserBootstrap(user: User) {
  if (!user.email) return;

  const admin = createAdminClient();

  await admin.from("profiles").upsert({
    id: user.id,
    email: user.email,
    full_name: user.user_metadata?.full_name ?? null,
  });

  await admin
    .from("event_members")
    .update({
      user_id: user.id,
      accepted_at: new Date().toISOString(),
    })
    .eq("email", user.email)
    .is("user_id", null);

  const { data: event } = await admin
    .from("events")
    .select("id, owner_id")
    .eq("slug", SEED_EVENT_SLUG)
    .single<{ id: string; owner_id: string | null }>();

  if (!event || event.owner_id) return;

  const { data: claimed } = await admin
    .from("events")
    .update({ owner_id: user.id })
    .eq("id", event.id)
    .is("owner_id", null)
    .select("id")
    .single<{ id: string }>();

  if (!claimed) return;

  await admin.from("event_members").upsert(
    {
      event_id: event.id,
      user_id: user.id,
      email: user.email,
      role: "owner",
      accepted_at: new Date().toISOString(),
    },
    {
      onConflict: "event_id,email",
    },
  );
}

export async function getEventRole(eventId: string, user: User) {
  if (!user.email) return null;

  const admin = createAdminClient();
  const { data: event } = await admin
    .from("events")
    .select("owner_id")
    .eq("id", eventId)
    .single<{ owner_id: string | null }>();

  if (event?.owner_id === user.id) {
    return "owner" satisfies EventRole;
  }

  const { data: member } = await admin
    .from("event_members")
    .select("role")
    .eq("event_id", eventId)
    .or(`user_id.eq.${user.id},email.eq.${user.email}`)
    .maybeSingle<{ role: EventRole }>();

  return member?.role ?? null;
}

export async function getUserEvents(user: User) {
  if (!user.email) return [];

  const admin = createAdminClient();
  const ownedEventsResult = await admin
    .from("events")
    .select("id, name, slug, owner_id, created_at")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true });

  if (ownedEventsResult.error) {
    throw new Error(ownedEventsResult.error.message);
  }

  const memberEventsResult = await admin
    .from("event_members")
    .select("role, event_id, events(id, name, slug, owner_id, created_at)")
    .or(`user_id.eq.${user.id},email.eq.${user.email}`)
    .order("created_at", { ascending: true });

  if (memberEventsResult.error) {
    throw new Error(memberEventsResult.error.message);
  }

  const ownedEvents = (ownedEventsResult.data ?? []).map((event) => ({
    id: event.id,
    name: event.name,
    slug: event.slug,
    role: "owner" as EventRole,
  }));

  const memberEvents = (memberEventsResult.data ?? [])
    .map((member) => {
      const event = Array.isArray(member.events) ? member.events[0] : member.events;

      if (!event) return null;

      return {
        id: event.id,
        name: event.name,
        slug: event.slug,
        role: member.role as EventRole,
      };
    })
    .filter(Boolean) as Array<{
    id: string;
    name: string;
    slug: string;
    role: EventRole;
  }>;

  const deduped = new Map<string, { id: string; name: string; slug: string; role: EventRole }>();

  for (const event of [...ownedEvents, ...memberEvents]) {
    if (!deduped.has(event.id)) {
      deduped.set(event.id, event);
    }
  }

  return [...deduped.values()];
}

export function canScan(role: EventRole | null) {
  return role === "owner" || role === "admin" || role === "moderator";
}

export function canViewEvent(role: EventRole | null) {
  return Boolean(role);
}
