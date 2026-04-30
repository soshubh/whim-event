import { NextRequest } from "next/server";
import QRCode from "qrcode";
import { sendRegistrationEmail } from "@/lib/brevo";
import { createAdminClient } from "@/lib/supabase/admin";
import { humanizeFieldKey, parseKeyValuePayload, pickField } from "@/lib/webhook-payload";

type WebhookRecord = {
  id: string;
  event_id: string;
  name: string;
  slug: string;
  accepted_payloads: string[];
  is_active: boolean;
};

type EventRecord = {
  id: string;
  name: string;
  settings: {
    email_on_registration?: boolean;
  };
};

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: corsHeaders,
  });
}

export async function POST(
  request: NextRequest,
  context: RouteContext<"/api/webhooks/[webhookId]">,
) {
  const { webhookId } = await context.params;
  const admin = createAdminClient();
  const payloadPreview = await readPayloadPreview(request);
  const parsed = await parseKeyValuePayload(request);
  const webhook = await getWebhook(admin, webhookId);

  if (!webhook) {
    return Response.json(
      {
        ok: false,
        webhookId,
        error: "Webhook not found or inactive.",
      },
      { status: 404, headers: corsHeaders },
    );
  }

  if (!parsed.ok) {
    await logWebhookError(admin, {
      eventId: webhook.event_id,
      webhookId: webhook.id,
      reason: parsed.error,
      contentType: request.headers.get("content-type"),
      payloadPreview,
    });

    return Response.json(
      {
        ok: false,
        webhookId,
        storedAs: "webhook_error",
        error: parsed.error,
      },
      { status: 400, headers: corsHeaders },
    );
  }

  if (!webhook.accepted_payloads.includes(parsed.payloadType)) {
    const reason = `Webhook does not accept ${parsed.payloadType} payloads.`;

    await logWebhookError(admin, {
      eventId: webhook.event_id,
      webhookId: webhook.id,
      reason,
      contentType: request.headers.get("content-type"),
      payloadPreview,
    });

    return Response.json(
      {
        ok: false,
        webhookId,
        storedAs: "webhook_error",
        error: reason,
      },
      { status: 415, headers: corsHeaders },
    );
  }

  const event = await getEvent(admin, webhook.event_id);

  if (!event) {
    return Response.json(
      {
        ok: false,
        webhookId,
        error: "Webhook event was not found.",
      },
      { status: 500, headers: corsHeaders },
    );
  }

  const attendeeNumber = createAttendeeNumber();
  const name = pickField(parsed.fields, ["name", "full_name", "fullname", "first_name"]);
  const email = pickField(parsed.fields, ["email", "email_address"]);
  const phone = pickField(parsed.fields, ["phone", "mobile", "phone_number", "whatsapp"]);
  const qrToken = crypto.randomUUID();
  const qrUrl = `${process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin}/scan/${qrToken}`;
  const qrPngDataUrl = await QRCode.toDataURL(qrUrl, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: 280,
  });

  const { data: lead, error: leadError } = await admin
    .from("leads")
    .insert({
      event_id: event.id,
      webhook_id: webhook.id,
      attendee_number: attendeeNumber,
      qr_token: qrToken,
      name,
      email,
      phone,
      payload: parsed.fields,
      source: webhook.name,
    })
    .select("id, attendee_number, qr_token")
    .single();

  if (leadError) {
    await logWebhookError(admin, {
      eventId: event.id,
      webhookId: webhook.id,
      reason: leadError.message,
      contentType: request.headers.get("content-type"),
      payloadPreview,
    });

    return Response.json(
      {
        ok: false,
        webhookId,
        storedAs: "webhook_error",
        error: "Lead could not be stored.",
      },
      { status: 500, headers: corsHeaders },
    );
  }

  await upsertFieldLabels(admin, event.id, Object.keys(parsed.fields));

  const emailResult = await maybeSendRegistrationEmail({
    attendeeNumber,
    email,
    event,
    name,
    qrPngDataUrl,
    qrUrl,
  });

  return Response.json(
    {
      ok: true,
      webhookId,
      storedAs: "lead",
      leadId: lead.id,
      attendeeNumber,
      qrToken,
      email: emailResult,
      fields: parsed.fields,
    },
    { status: 201, headers: corsHeaders },
  );
}

async function getWebhook(admin: ReturnType<typeof createAdminClient>, slug: string) {
  const { data, error } = await admin
    .from("webhooks")
    .select("id, event_id, name, slug, accepted_payloads, is_active")
    .eq("slug", slug)
    .eq("is_active", true)
    .single<WebhookRecord>();

  if (error) return null;
  return data;
}

async function getEvent(admin: ReturnType<typeof createAdminClient>, eventId: string) {
  const { data, error } = await admin
    .from("events")
    .select("id, name, settings")
    .eq("id", eventId)
    .single<EventRecord>();

  if (error) return null;
  return data;
}

async function logWebhookError(
  admin: ReturnType<typeof createAdminClient>,
  input: {
    eventId: string;
    webhookId: string;
    reason: string;
    contentType: string | null;
    payloadPreview: string;
  },
) {
  await admin.from("webhook_errors").insert({
    event_id: input.eventId,
    webhook_id: input.webhookId,
    reason: input.reason,
    content_type: input.contentType,
    payload_preview: input.payloadPreview,
  });
}

async function upsertFieldLabels(
  admin: ReturnType<typeof createAdminClient>,
  eventId: string,
  fieldKeys: string[],
) {
  if (fieldKeys.length === 0) return;

  await admin.from("lead_field_labels").upsert(
    fieldKeys.map((fieldKey) => ({
      event_id: eventId,
      field_key: fieldKey,
      label: humanizeFieldKey(fieldKey),
    })),
    {
      onConflict: "event_id,field_key",
      ignoreDuplicates: true,
    },
  );
}

async function maybeSendRegistrationEmail(input: {
  attendeeNumber: string;
  email: string | null;
  event: EventRecord;
  name: string | null;
  qrPngDataUrl: string;
  qrUrl: string;
}) {
  if (!input.email) {
    return { sent: false, reason: "No email field found." };
  }

  if (input.event.settings.email_on_registration === false) {
    return { sent: false, reason: "Registration email disabled for this event." };
  }

  try {
    await sendRegistrationEmail({
      attendeeNumber: input.attendeeNumber,
      eventName: input.event.name,
      qrPngDataUrl: input.qrPngDataUrl,
      qrUrl: input.qrUrl,
      recipientEmail: input.email,
      recipientName: input.name,
    });

    return { sent: true };
  } catch (error) {
    return {
      sent: false,
      reason: error instanceof Error ? error.message : "Email failed.",
    };
  }
}

async function readPayloadPreview(request: NextRequest) {
  try {
    const preview = await request.clone().text();
    return preview.slice(0, 2000);
  } catch {
    return "";
  }
}

function createAttendeeNumber() {
  const id = Math.floor(100000 + Math.random() * 900000);
  return `ATT-${id}`;
}
