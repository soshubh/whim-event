import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Button } from "@/app/components/ui";
import { recordScan } from "@/app/scan/actions";
import { canScan, canViewEvent, getEventRole, requireUser } from "@/lib/authz";
import { createAdminClient } from "@/lib/supabase/admin";

type PageProps = {
  params: Promise<{
    qrToken: string;
  }>;
};

type ScanLead = {
  id: string;
  event_id: string;
  attendee_number: string;
  qr_token: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  status: "registered" | "checked_in" | "checked_out";
  source: string | null;
  registered_at: string;
  last_scan_at: string | null;
  payload: Record<string, unknown>;
  events: {
    name: string;
  } | null;
};

type ScanLog = {
  id: string;
  action: "check_in" | "check_out" | "scan";
  result: "success" | "blocked" | "duplicate" | "not_found";
  created_at: string;
  metadata: Record<string, unknown>;
};

export const dynamic = "force-dynamic";

export default async function ScanPage({ params }: PageProps) {
  const { qrToken } = await params;
  const user = await requireUser(`/scan/${qrToken}`);
  const admin = createAdminClient();
  const { data: lead, error } = await admin
    .from("leads")
    .select(
      "id, event_id, attendee_number, qr_token, name, email, phone, status, source, registered_at, last_scan_at, payload, events(name)",
    )
    .eq("qr_token", qrToken)
    .single<ScanLead>();

  if (error || !lead) {
    notFound();
  }

  const role = await getEventRole(lead.event_id, user);
  const hasScannerAccess = canScan(role);

  if (!canViewEvent(role)) {
    return (
      <main className="auth-shell">
        <section className="auth-panel">
          <div className="auth-copy">
            <p className="eyebrow">Access required</p>
            <h1>You are not a member of this event.</h1>
            <p>Ask the event owner to invite your email before scanning this attendee.</p>
          </div>
          <a className="button button-secondary" href="/logout">
            Sign out
          </a>
        </section>
      </main>
    );
  }

  const { data: logs } = await admin
    .from("scan_logs")
    .select("id, action, result, created_at, metadata")
    .eq("lead_id", lead.id)
    .order("created_at", { ascending: false })
    .limit(6)
    .returns<ScanLog[]>();

  const displayName = lead.name || String(lead.payload.full_name || lead.payload.name || "Unnamed attendee");
  const ticket = String(lead.payload.ticket_type || lead.payload.ticket || "General");

  return (
    <main className="scan-shell">
      <section className="scan-panel">
        <header className="scan-header">
          <Link href="/" className="scan-back">
            EventHook
          </Link>
          <Badge tone={getStatusTone(lead.status)}>{lead.status.replace("_", " ")}</Badge>
        </header>

        <div className="scan-hero">
          <p className="eyebrow">{lead.events?.name || "Event"}</p>
          <h1>{displayName}</h1>
          <p>{lead.email || "No email captured"}</p>
        </div>

        <div className="scan-details">
          <ScanDetail label="Attendee number" value={lead.attendee_number} />
          <ScanDetail label="Ticket" value={ticket} />
          <ScanDetail label="Source" value={lead.source || "Webhook"} />
          <ScanDetail label="Registered" value={formatDateTime(lead.registered_at)} />
          <ScanDetail label="Last scan" value={lead.last_scan_at ? formatDateTime(lead.last_scan_at) : "Not scanned"} />
          <ScanDetail label="Phone" value={lead.phone || "Not captured"} />
        </div>

        {hasScannerAccess ? (
          <div className="scan-actions">
            <ScanActionForm
              action="check_in"
              buttonClassName="button button-primary"
              eventId={lead.event_id}
              leadId={lead.id}
              qrToken={lead.qr_token}
            >
              Check in
            </ScanActionForm>
            <ScanActionForm
              action="check_out"
              buttonClassName="button button-secondary"
              eventId={lead.event_id}
              leadId={lead.id}
              qrToken={lead.qr_token}
            >
              Check out
            </ScanActionForm>
          </div>
        ) : (
          <p className="auth-error">Viewer access can inspect this attendee, but cannot scan.</p>
        )}

        <section className="scan-history">
          <div className="section-heading">
            <div>
              <p className="eyebrow">History</p>
              <h2>Scan Activity</h2>
            </div>
          </div>
          {logs && logs.length > 0 ? (
            <div className="scan-log-list">
              {logs.map((log) => (
                <article className="scan-log-row" key={log.id}>
                  <div>
                    <strong>{log.action.replace("_", " ")}</strong>
                    <span>{formatDateTime(log.created_at)}</span>
                  </div>
                  <Badge tone={log.result === "success" ? "success" : "danger"}>{log.result}</Badge>
                </article>
              ))}
            </div>
          ) : (
            <p className="scan-empty">No scans yet.</p>
          )}
        </section>
      </section>

      <aside className="scan-side">
        <div className="scan-side-card">
          <p className="eyebrow">Scanner mode</p>
          <h2>{hasScannerAccess ? "Authorized scanner" : "Viewer mode"}</h2>
          <p>
            Signed in as {user.email}. Current event role: {role}.
          </p>
          <Button variant="ghost">Authenticated</Button>
        </div>
      </aside>
    </main>
  );
}

function ScanDetail({ label, value }: { label: string; value: string }) {
  return (
    <article>
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function ScanActionForm({
  action,
  buttonClassName,
  children,
  eventId,
  leadId,
  qrToken,
}: {
  action: "check_in" | "check_out";
  buttonClassName: string;
  children: React.ReactNode;
  eventId: string;
  leadId: string;
  qrToken: string;
}) {
  return (
    <form action={recordScan}>
      <input type="hidden" name="leadId" value={leadId} />
      <input type="hidden" name="eventId" value={eventId} />
      <input type="hidden" name="qrToken" value={qrToken} />
      <input type="hidden" name="action" value={action} />
      <button className={buttonClassName} type="submit">
        {children}
      </button>
    </form>
  );
}

function getStatusTone(status: ScanLead["status"]) {
  if (status === "checked_in") return "success";
  if (status === "checked_out") return "warning";
  return "neutral";
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
