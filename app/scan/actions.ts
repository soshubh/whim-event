"use server";

import { revalidatePath } from "next/cache";
import { canScan, getEventRole } from "@/lib/authz";
import { recordLeadScan, type ScanAction } from "@/lib/scans";
import { createClient } from "@/lib/supabase/server";

export async function recordScan(formData: FormData) {
  const leadId = String(formData.get("leadId") || "");
  const eventId = String(formData.get("eventId") || "");
  const qrToken = String(formData.get("qrToken") || "");
  const action = String(formData.get("action") || "") as ScanAction;

  if (!leadId || !eventId || !qrToken || !["check_in", "check_out"].includes(action)) {
    throw new Error("Invalid scan request.");
  }

  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new Error("Login required.");
  }

  const role = await getEventRole(eventId, user);

  if (!canScan(role)) {
    throw new Error("You do not have scanner access for this event.");
  }

  await recordLeadScan({ action, eventId, leadId, qrToken });

  revalidatePath(`/scan/${qrToken}`);
  revalidatePath("/");
}
