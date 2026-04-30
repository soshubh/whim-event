import { NextRequest } from "next/server";
import { canScan, getEventRole } from "@/lib/authz";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { recordLeadScan, type ScanAction } from "@/lib/scans";

type ScanRequest = {
  action?: ScanAction;
  qrToken?: string;
};

type LeadRecord = {
  id: string;
  event_id: string;
  attendee_number: string;
  qr_token: string;
};

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return Response.json(
      {
        ok: false,
        error: "Login required.",
      },
      { status: 401 },
    );
  }

  const body = (await request.json()) as ScanRequest;

  if (!body.qrToken || !body.action || !["check_in", "check_out"].includes(body.action)) {
    return Response.json(
      {
        ok: false,
        error: "Send qrToken and action as check_in or check_out.",
      },
      { status: 400 },
    );
  }

  const admin = createAdminClient();
  const { data: lead, error } = await admin
    .from("leads")
    .select("id, event_id, attendee_number, qr_token")
    .eq("qr_token", body.qrToken)
    .single<LeadRecord>();

  if (error || !lead) {
    return Response.json(
      {
        ok: false,
        error: "Attendee QR token was not found.",
      },
      { status: 404 },
    );
  }

  const role = await getEventRole(lead.event_id, user);

  if (!canScan(role)) {
    return Response.json(
      {
        ok: false,
        error: "Scanner role required.",
      },
      { status: 403 },
    );
  }

  const result = await recordLeadScan({
    action: body.action,
    eventId: lead.event_id,
    leadId: lead.id,
    qrToken: lead.qr_token,
    scanner: "api-dev-scanner",
  });

  return Response.json({
    ok: true,
    attendeeNumber: lead.attendee_number,
    ...result,
  });
}
