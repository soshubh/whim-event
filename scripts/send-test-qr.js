/* eslint-disable @typescript-eslint/no-require-imports */
const { createClient } = require("@supabase/supabase-js");
const QRCode = require("qrcode");

async function main() {
  const admin = createClient(
    required("NEXT_PUBLIC_SUPABASE_URL"),
    required("SUPABASE_SERVICE_ROLE_KEY"),
    { auth: { persistSession: false } },
  );

  const email = "workforshubhsingh@gmail.com";
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  const users = await admin.auth.admin.listUsers({ page: 1, perPage: 100 });
  if (users.error) throw users.error;

  const user = users.data.users.find((candidate) => candidate.email?.toLowerCase() === email);
  if (!user) throw new Error("Auth user not found");

  let event = await admin
    .from("events")
    .select("id,name,slug")
    .eq("slug", "eventhook-test-event")
    .maybeSingle();

  if (event.error) throw event.error;

  if (!event.data) {
    event = await admin
      .from("events")
      .insert({
        owner_id: user.id,
        name: "EventHook Test Event",
        slug: "eventhook-test-event",
        settings: {
          allow_reentry: true,
          scan_cooldown_minutes: 10,
          same_scanner_rescan_allowed: false,
          email_on_registration: true,
          email_on_check_in: false,
          email_on_check_out: false,
        },
      })
      .select("id,name,slug")
      .single();

    if (event.error) throw event.error;
  }

  const member = await admin.from("event_members").upsert(
    {
      event_id: event.data.id,
      user_id: user.id,
      email,
      role: "owner",
      accepted_at: new Date().toISOString(),
    },
    { onConflict: "event_id,email" },
  );
  if (member.error) throw member.error;

  const attendeeNumber = `ATT-${Math.floor(100000 + Math.random() * 900000)}`;
  const qrToken = crypto.randomUUID();
  const lead = await admin
    .from("leads")
    .insert({
      event_id: event.data.id,
      attendee_number: attendeeNumber,
      qr_token: qrToken,
      name: "Shubh Singh",
      email,
      status: "registered",
      payload: {
        full_name: "Shubh Singh",
        email,
        ticket_type: "Owner Pass",
      },
      source: "Manual QR send",
    })
    .select("id,attendee_number,qr_token")
    .single();

  if (lead.error) throw lead.error;

  const qrUrl = `${appUrl}/scan/${lead.data.qr_token}`;
  const qrPngDataUrl = await QRCode.toDataURL(qrUrl, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: 280,
  });

  await sendRegistrationEmail({
    attendeeNumber: lead.data.attendee_number,
    eventName: event.data.name,
    qrPngDataUrl,
    qrUrl,
    recipientEmail: email,
    recipientName: "Shubh Singh",
  });

  console.log(
    JSON.stringify(
      {
        ok: true,
        event: event.data.slug,
        attendeeNumber: lead.data.attendee_number,
        qrUrl,
        email,
      },
      null,
      2,
    ),
  );
}

async function sendRegistrationEmail(input) {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "api-key": required("BREVO_API_KEY"),
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sender: {
        email: required("BREVO_FROM_EMAIL"),
        name: process.env.BREVO_FROM_NAME || "EventHook",
      },
      to: [
        {
          email: input.recipientEmail,
          name: input.recipientName || input.recipientEmail,
        },
      ],
      subject: `Your QR code for ${input.eventName}`,
      htmlContent: `<div style="font-family:Arial,sans-serif;color:#17202a;line-height:1.5"><h1 style="font-size:22px;margin:0 0 12px">${escapeHtml(input.eventName)}</h1><p style="margin:0 0 16px">Your registration is confirmed. Use this QR code at event entry.</p><p style="margin:0 0 8px"><strong>Attendee number:</strong> ${escapeHtml(input.attendeeNumber)}</p><p style="margin:0 0 16px"><a href="${escapeHtml(input.qrUrl)}">Open QR link</a></p><img src="${input.qrPngDataUrl}" alt="Event QR code" width="220" height="220" /></div>`,
      attachment: [
        {
          name: `${input.attendeeNumber}-qr.png`,
          content: input.qrPngDataUrl.replace(/^data:image\/png;base64,/, ""),
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function required(key) {
  const value = process.env[key];
  if (!value) throw new Error(`Missing env: ${key}`);
  return value;
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
