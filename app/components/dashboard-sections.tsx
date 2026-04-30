import { updateEventNameAction } from "@/app/actions/event-actions";
import { CopyButton } from "@/app/components/copy-button";
import { Badge, Button, EmptyInput, Section, StatCard } from "@/app/components/ui";
import type { EventRole } from "@/lib/authz";

type WebhookSource = {
  name: string;
  endpoint: string;
  format: string;
  status: string;
  received: number;
  errors: number;
};

type DynamicField = {
  key: string;
  label: string;
  usage: string;
};

type Lead = {
  id: string;
  attendeeNo: string;
  name: string;
  email: string;
  source: string;
  ticket: string;
  status: string;
  lastScan: string;
  scans: number;
};

type Member = {
  name: string;
  email: string;
  role: EventRole;
  access: string;
};

type ScanRule = {
  label: string;
  value: string;
};

type UserEvent = {
  id: string;
  name: string;
  slug: string;
  role: EventRole;
};

export function OverviewSections({
  stats,
  webhookUrl,
}: {
  stats: Array<{ label: string; value: string; detail: string }>;
  webhookUrl: string;
}) {
  return (
    <>
      <section className="hero-panel">
        <div className="hero-copy">
          <Badge tone="success">Live event</Badge>
          <h2>Collect registrations from any key-value form, then run QR check-in from one dashboard.</h2>
          <p>
            Each webhook stores raw payload context, parsed fields, generated attendee numbers,
            QR tokens, delivery status, scan history, and validation errors.
          </p>
        </div>
        <div className="webhook-card">
          <span>Primary webhook</span>
          <div className="webhook-url-row">
            <code>{webhookUrl || "Create a webhook to generate an endpoint."}</code>
            <CopyButton disabled={!webhookUrl} label="Copy" text={webhookUrl} />
          </div>
          <div className="webhook-actions">
            <Badge>JSON</Badge>
            <Badge>Form data</Badge>
            <Badge>URL encoded</Badge>
          </div>
        </div>
      </section>

      <section className="stats-grid">
        {stats.map((stat) => (
          <StatCard {...stat} key={stat.label} />
        ))}
      </section>
    </>
  );
}

export function WebhooksSections({
  dynamicFields,
  webhookSources,
}: {
  dynamicFields: DynamicField[];
  webhookSources: WebhookSource[];
}) {
  return (
    <>
      <div className="content-grid">
        <Section
          eyebrow="Intake"
          title="Webhook Sources"
          action={<Button variant="ghost">View errors</Button>}
        >
          <div className="source-list">
            {webhookSources.map((source) => (
              <article className="source-row" key={source.endpoint}>
                <div>
                  <strong>{source.name}</strong>
                  <code>/api/webhooks/{source.endpoint}</code>
                </div>
                <span>{source.format}</span>
                <span>{source.received} leads</span>
                <Badge tone={source.status === "active" ? "success" : "danger"}>
                  {source.errors} errors
                </Badge>
              </article>
            ))}
          </div>
        </Section>

        <Section eyebrow="Fields" title="Auto-Detected Data">
          <div className="field-list">
            {dynamicFields.map((field) => (
              <article className="field-row" key={field.key}>
                <div>
                  <code>{field.key}</code>
                  <strong>{field.label}</strong>
                </div>
                <p>{field.usage}</p>
              </article>
            ))}
          </div>
        </Section>
      </div>

      <Section eyebrow="Setup" title="Create Event Webhook">
        <form className="setup-form">
          <EmptyInput label="Webhook name" value="Website registration" />
          <EmptyInput label="Accepted payload" value="Key-value JSON, form-data, or URL encoded" />
          <EmptyInput label="QR email provider" value="Brevo transactional email" />
          <EmptyInput label="Duplicate policy" value="Email or phone can update existing lead" />
        </form>
      </Section>
    </>
  );
}

export function LeadsSection({ leads }: { leads: Lead[] }) {
  return (
    <Section
      eyebrow="Operations"
      title="Lead Dashboard"
      action={<Button variant="secondary">Export CSV</Button>}
    >
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Attendee</th>
              <th>Number</th>
              <th>Source</th>
              <th>Ticket</th>
              <th>Status</th>
              <th>Last scan</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => (
              <tr key={lead.id}>
                <td>
                  <strong>{lead.name}</strong>
                  <span>{lead.email}</span>
                </td>
                <td>{lead.attendeeNo}</td>
                <td>{lead.source}</td>
                <td>{lead.ticket}</td>
                <td>
                  <Badge tone={getLeadTone(lead.status)}>{lead.status.replace("_", " ")}</Badge>
                </td>
                <td>
                  {lead.lastScan}
                  <span>{lead.scans} scans</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}

export function ScannerSection({ scanRules }: { scanRules: ScanRule[] }) {
  return (
    <Section eyebrow="Scanner" title="Check-In Rules">
      <div className="scanner-layout">
        <div className="qr-preview">
          <div className="qr-grid" aria-hidden="true">
            {Array.from({ length: 49 }).map((_, index) => (
              <span className={index % 3 === 0 || index % 7 === 0 ? "filled" : ""} key={index} />
            ))}
          </div>
          <strong>FM-10241</strong>
          <p>Scan QR or enter attendee number.</p>
        </div>
        <div className="rule-list">
          {scanRules.map((rule) => (
            <article className="rule-row" key={rule.label}>
              <span>{rule.label}</span>
              <strong>{rule.value}</strong>
            </article>
          ))}
        </div>
      </div>
    </Section>
  );
}

export function MembersSection({ members }: { members: Member[] }) {
  return (
    <Section eyebrow="Access" title="Event Members">
      <div className="member-list">
        {members.map((member) => (
          <article className="member-row" key={member.email}>
            <div>
              <strong>{member.name}</strong>
              <span>{member.email}</span>
            </div>
            <Badge tone={member.role === "owner" || member.role === "admin" ? "warning" : "neutral"}>
              {member.role}
            </Badge>
            <p>{member.access}</p>
          </article>
        ))}
      </div>
    </Section>
  );
}

export function SettingsSections({
  activeEvent,
}: {
  activeEvent: UserEvent;
}) {
  return (
    <div className="settings-grid">
      <Section eyebrow="Event settings" title="Selected event">
        <form action={updateEventNameAction} className="create-event-form">
          <input name="eventId" type="hidden" value={activeEvent.id} />
          <input name="eventSlug" type="hidden" value={activeEvent.slug} />
          <label className="field">
            <span>Event name</span>
            <input
              autoComplete="off"
              name="eventName"
              defaultValue={activeEvent.name}
              required
              type="text"
            />
          </label>
          <button className="button button-primary" type="submit">
            Save event name
          </button>
        </form>

        <div className="settings-readonly">
          <article className="settings-readonly-row">
            <span>Event slug</span>
            <strong>{activeEvent.slug}</strong>
          </article>
          <article className="settings-readonly-row">
            <span>Access role</span>
            <Badge tone={activeEvent.role === "owner" || activeEvent.role === "admin" ? "warning" : "neutral"}>
              {activeEvent.role}
            </Badge>
          </article>
        </div>
      </Section>
    </div>
  );
}

function getLeadTone(status: string) {
  if (status === "checked_in") return "success";
  if (status === "checked_out") return "warning";
  return "neutral";
}
