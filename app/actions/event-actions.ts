"use server";

import { requireUser } from "@/lib/authz";
import { createAdminClient } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";

export async function createEventAction(formData: FormData) {
  const user = await requireUser("/");
  const admin = createAdminClient();
  const eventName = String(formData.get("eventName") || "").trim();
  const returnTo = normalizeReturnPath(String(formData.get("returnTo") || "/"));

  if (eventName.length < 3) {
    throw new Error("Event name must be at least 3 characters.");
  }

  const baseSlug = slugify(eventName) || slugify(user.email?.split("@")[0] || "eventhook-event");
  const slug = `${baseSlug}-${Math.floor(Date.now() / 1000)}`;

  const event = await admin
    .from("events")
    .insert({
      owner_id: user.id,
      name: eventName,
      slug,
    })
    .select("id, slug")
    .single<{ id: string; slug: string }>();

  if (event.error || !event.data) {
    throw new Error(event.error?.message || "Event could not be created.");
  }

  const membership = await admin.from("event_members").upsert(
    {
      event_id: event.data.id,
      user_id: user.id,
      email: user.email,
      role: "owner",
      accepted_at: new Date().toISOString(),
    },
    {
      onConflict: "event_id,email",
    },
  );

  if (membership.error) {
    throw new Error(membership.error.message);
  }

  await admin.from("webhooks").insert({
    event_id: event.data.id,
    name: "Primary registration",
    slug: `evt_${slugify(slug).slice(0, 40)}`,
    created_by: user.id,
  });

  redirect(buildEventRoute(event.data.slug, returnTo));
}

export async function switchEventAction(formData: FormData) {
  const event = String(formData.get("event") || "").trim();
  const returnTo = normalizeReturnPath(String(formData.get("returnTo") || "/"));

  if (!event) {
    redirect(returnTo);
  }

  redirect(buildEventRoute(event, returnTo));
}

export async function updateEventNameAction(formData: FormData) {
  const user = await requireUser("/");
  const admin = createAdminClient();
  const eventId = String(formData.get("eventId") || "").trim();
  const eventSlug = String(formData.get("eventSlug") || "").trim();
  const eventName = String(formData.get("eventName") || "").trim();

  if (!eventId || !eventSlug) {
    throw new Error("Event reference is missing.");
  }

  if (eventName.length < 3) {
    throw new Error("Event name must be at least 3 characters.");
  }

  const { data: event, error: eventError } = await admin
    .from("events")
    .select("id, owner_id")
    .eq("id", eventId)
    .eq("slug", eventSlug)
    .single<{ id: string; owner_id: string | null }>();

  if (eventError || !event) {
    throw new Error("Event could not be found.");
  }

  const isOwner = event.owner_id === user.id;

  if (!isOwner) {
    const { data: member, error: memberError } = await admin
      .from("event_members")
      .select("role")
      .eq("event_id", event.id)
      .or(`user_id.eq.${user.id},email.eq.${user.email}`)
      .maybeSingle<{ role: string }>();

    if (memberError) {
      throw new Error(memberError.message);
    }

    if (!member || !["owner", "admin"].includes(member.role)) {
      throw new Error("You do not have permission to update this event.");
    }
  }

  const updateResult = await admin
    .from("events")
    .update({ name: eventName })
    .eq("id", event.id);

  if (updateResult.error) {
    throw new Error(updateResult.error.message);
  }

  redirect(`/events/${eventSlug}/settings`);
}

function buildEventRoute(eventSlug: string, sectionPath: string) {
  if (sectionPath === "/") {
    return `/events/${eventSlug}`;
  }

  return `/events/${eventSlug}${sectionPath}`;
}

function normalizeReturnPath(path: string) {
  if (!path.startsWith("/") || path.startsWith("//")) {
    return "/";
  }

  return path;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}
