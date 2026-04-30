import { createAdminClient } from "@/lib/supabase/admin";

export type ScanAction = "check_in" | "check_out";

export async function recordLeadScan(input: {
  action: ScanAction;
  eventId: string;
  leadId: string;
  qrToken: string;
  scanner?: string;
}) {
  const admin = createAdminClient();
  const nextStatus = input.action === "check_in" ? "checked_in" : "checked_out";
  const scannedAt = new Date().toISOString();

  const { error: leadError } = await admin
    .from("leads")
    .update({
      status: nextStatus,
      last_scan_at: scannedAt,
    })
    .eq("id", input.leadId)
    .eq("event_id", input.eventId)
    .eq("qr_token", input.qrToken);

  if (leadError) {
    throw new Error(leadError.message);
  }

  const { error: logError } = await admin.from("scan_logs").insert({
    event_id: input.eventId,
    lead_id: input.leadId,
    action: input.action,
    result: "success",
    metadata: {
      scanner: input.scanner || "public-dev-scanner",
      source: "scan_page",
    },
  });

  if (logError) {
    throw new Error(logError.message);
  }

  return {
    status: nextStatus,
    scannedAt,
  };
}
