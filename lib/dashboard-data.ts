import {
  dynamicFields as fallbackFields,
  eventOverview as fallbackOverview,
  leads as fallbackLeads,
  members,
  scanRules,
  webhookSources as fallbackWebhooks,
} from "@/lib/platform-data";
import { createAdminClient } from "@/lib/supabase/admin";
import { cache } from "react";

type EventRow = {
  id: string;
  name: string;
  starts_at: string | null;
};

type WebhookRow = {
  name: string;
  slug: string;
  accepted_payloads: string[];
  is_active: boolean;
};

type LeadRow = {
  id: string;
  attendee_number: string;
  name: string | null;
  email: string | null;
  status: "registered" | "checked_in" | "checked_out";
  source: string | null;
  registered_at: string;
  last_scan_at: string | null;
  payload: Record<string, unknown>;
};

type FieldRow = {
  field_key: string;
  label: string;
};

const getEventBySlug = cache(async (eventSlug: string) => {
  const admin = createAdminClient();
  const { data: event, error } = await admin
    .from("events")
    .select("id, name, starts_at")
    .eq("slug", eventSlug)
    .single<EventRow>();

  if (error || !event) {
    return null;
  }

  return event;
});

const getWebhooksByEventId = cache(async (eventId: string) => {
  const admin = createAdminClient();
  const result = await admin
    .from("webhooks")
    .select("name, slug, accepted_payloads, is_active")
    .eq("event_id", eventId)
    .order("created_at", { ascending: true });

  if (result.error) {
    throw new Error(result.error.message);
  }

  return (result.data ?? []) as WebhookRow[];
});

const getFieldLabelsByEventId = cache(async (eventId: string) => {
  const admin = createAdminClient();
  const result = await admin
    .from("lead_field_labels")
    .select("field_key, label")
    .eq("event_id", eventId)
    .order("field_key");

  if (result.error) {
    throw new Error(result.error.message);
  }

  return (result.data ?? []) as FieldRow[];
});

const getWebhookErrorCountByEventId = cache(async (eventId: string) => {
  const admin = createAdminClient();
  const result = await admin
    .from("webhook_errors")
    .select("id")
    .eq("event_id", eventId);

  if (result.error) {
    throw new Error(result.error.message);
  }

  return result.data?.length ?? 0;
});

const getRecentLeadsByEventId = cache(async (eventId: string, limit = 12) => {
  const admin = createAdminClient();
  const result = await admin
    .from("leads")
    .select("id, attendee_number, name, email, status, source, registered_at, last_scan_at, payload")
    .eq("event_id", eventId)
    .order("registered_at", { ascending: false })
    .limit(limit);

  if (result.error) {
    throw new Error(result.error.message);
  }

  return (result.data ?? []) as LeadRow[];
});

export async function getOverviewData(eventSlug: string) {
  try {
    const event = await getEventBySlug(eventSlug);

    if (!event) {
      return getFallbackOverview();
    }

    const [webhooks, leads, errorCount] = await Promise.all([
      getWebhooksByEventId(event.id),
      getRecentLeadsByEventId(event.id),
      getWebhookErrorCountByEventId(event.id),
    ]);

    const checkedIn = leads.filter((lead) => lead.status === "checked_in").length;
    const checkedOut = leads.filter((lead) => lead.status === "checked_out").length;

    return {
      eventOverview: {
        name: event.name,
        date: event.starts_at ? formatDate(event.starts_at) : "Date not set",
        webhookBase: `${getAppBaseUrl()}/api/webhooks/`,
        stats: [
          { label: "Total leads", value: String(leads.length), detail: "From Supabase" },
          { label: "Checked in", value: String(checkedIn), detail: "Live lead status" },
          { label: "Currently inside", value: String(Math.max(checkedIn - checkedOut, 0)), detail: `${checkedOut} checked out` },
          { label: "Webhook errors", value: String(errorCount), detail: "Stored errors" },
        ],
      },
      webhookSources: webhooks.map((webhook) => ({
        name: webhook.name,
        endpoint: webhook.slug,
        format: webhook.accepted_payloads.map(formatPayloadType).join(", "),
        status: webhook.is_active ? "active" : "error",
        received: leads.length,
        errors: errorCount,
      })),
    };
  } catch {
    return getFallbackOverview();
  }
}

export async function getWebhooksPageData(eventSlug: string) {
  try {
    const event = await getEventBySlug(eventSlug);

    if (!event) {
      return getFallbackWebhooks();
    }

    const [webhooks, fields, errorCount] = await Promise.all([
      getWebhooksByEventId(event.id),
      getFieldLabelsByEventId(event.id),
      getWebhookErrorCountByEventId(event.id),
    ]);

    return {
      webhookSources: webhooks.map((webhook) => ({
        name: webhook.name,
        endpoint: webhook.slug,
        format: webhook.accepted_payloads.map(formatPayloadType).join(", "),
        status: webhook.is_active ? "active" : "error",
        received: 0,
        errors: errorCount,
      })),
      dynamicFields:
        fields.map((field) => ({
          key: field.field_key,
          label: field.label,
          usage: "Auto-detected from webhook payload",
        })) || fallbackFields,
    };
  } catch {
    return getFallbackWebhooks();
  }
}

export async function getLeadsPageData(eventSlug: string) {
  try {
    const event = await getEventBySlug(eventSlug);

    if (!event) {
      return { leads: fallbackLeads };
    }

    const leads = await getRecentLeadsByEventId(event.id);

    return {
      leads: leads.length > 0 ? leads.map(mapLeadForUi) : fallbackLeads,
    };
  } catch {
    return { leads: fallbackLeads };
  }
}

export async function getScannerPageData() {
  return {
    scanRules,
  };
}

export async function getMembersPageData() {
  return {
    members,
  };
}

function getFallbackOverview() {
  return {
    eventOverview: fallbackOverview,
    webhookSources: fallbackWebhooks,
  };
}

function getAppBaseUrl() {
  return (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");
}

function getFallbackWebhooks() {
  return {
    webhookSources: fallbackWebhooks,
    dynamicFields: fallbackFields,
  };
}

function mapLeadForUi(lead: LeadRow) {
  return {
    id: lead.id,
    attendeeNo: lead.attendee_number,
    name: lead.name || String(lead.payload.full_name || lead.payload.name || "Unnamed lead"),
    email: lead.email || String(lead.payload.email || "No email"),
    source: lead.source || "Webhook",
    ticket: String(lead.payload.ticket_type || lead.payload.ticket || "General"),
    status: lead.status,
    registeredAt: formatTime(lead.registered_at),
    lastScan: lead.last_scan_at ? formatTime(lead.last_scan_at) : "Not scanned",
    scans: lead.last_scan_at ? 1 : 0,
  };
}

function formatPayloadType(value: string) {
  return value.replace("json", "JSON").replace("form_data", "Form data").replace("urlencoded", "URL encoded");
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}
