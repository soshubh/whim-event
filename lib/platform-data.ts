export type Role = "owner" | "admin" | "moderator" | "viewer";

export type EventMember = {
  name: string;
  email: string;
  role: Role;
  access: string;
};

export type WebhookSource = {
  name: string;
  endpoint: string;
  format: "JSON" | "Form URL encoded" | "Form data";
  status: "active" | "error";
  received: number;
  errors: number;
};

export type Lead = {
  id: string;
  attendeeNo: string;
  name: string;
  email: string;
  source: string;
  ticket: string;
  status: "registered" | "checked_in" | "checked_out";
  registeredAt: string;
  lastScan: string;
  scans: number;
};

export type ScanRule = {
  label: string;
  value: string;
};

export const eventOverview = {
  name: "Founders Meetup 2026",
  date: "12 May 2026",
  webhookBase: "https://eventhook.app/api/webhooks/",
  stats: [
    { label: "Total leads", value: "1,284", detail: "+128 today" },
    { label: "Checked in", value: "742", detail: "58% attendance" },
    { label: "Currently inside", value: "681", detail: "61 checked out" },
    { label: "Webhook errors", value: "18", detail: "Needs review" },
  ],
};

export const webhookSources: WebhookSource[] = [
  {
    name: "Website registration",
    endpoint: "evt_fm26_primary",
    format: "JSON",
    status: "active",
    received: 894,
    errors: 3,
  },
  {
    name: "Partner landing page",
    endpoint: "evt_fm26_partner",
    format: "Form URL encoded",
    status: "active",
    received: 312,
    errors: 0,
  },
  {
    name: "Sponsor booth form",
    endpoint: "evt_fm26_sponsor",
    format: "Form data",
    status: "error",
    received: 78,
    errors: 15,
  },
];

export const dynamicFields = [
  { key: "full_name", label: "Full name", usage: "Primary attendee name" },
  { key: "email", label: "Email", usage: "QR delivery and lead identity" },
  { key: "phone", label: "Phone", usage: "Optional contact field" },
  { key: "ticket_type", label: "Ticket type", usage: "Access grouping" },
  { key: "company", label: "Company", usage: "Lead qualification" },
];

export const leads: Lead[] = [
  {
    id: "lead_001",
    attendeeNo: "FM-10241",
    name: "Aarav Mehta",
    email: "aarav@example.com",
    source: "Website registration",
    ticket: "VIP",
    status: "checked_in",
    registeredAt: "10:22 AM",
    lastScan: "11:03 AM",
    scans: 1,
  },
  {
    id: "lead_002",
    attendeeNo: "FM-10242",
    name: "Neha Rao",
    email: "neha@example.com",
    source: "Partner landing page",
    ticket: "General",
    status: "registered",
    registeredAt: "10:31 AM",
    lastScan: "Not scanned",
    scans: 0,
  },
  {
    id: "lead_003",
    attendeeNo: "FM-10243",
    name: "Kabir Singh",
    email: "kabir@example.com",
    source: "Sponsor booth form",
    ticket: "Founder",
    status: "checked_out",
    registeredAt: "10:46 AM",
    lastScan: "12:18 PM",
    scans: 2,
  },
  {
    id: "lead_004",
    attendeeNo: "FM-10244",
    name: "Mira Iyer",
    email: "mira@example.com",
    source: "Website registration",
    ticket: "VIP",
    status: "checked_in",
    registeredAt: "11:04 AM",
    lastScan: "11:42 AM",
    scans: 1,
  },
];

export const members: EventMember[] = [
  {
    name: "Shubh Singh",
    email: "owner@example.com",
    role: "owner",
    access: "Billing, settings, webhooks, members, scanner",
  },
  {
    name: "Priya Kapoor",
    email: "admin@example.com",
    role: "admin",
    access: "Event setup, members, scanner, exports",
  },
  {
    name: "Rohan Shah",
    email: "moderator@example.com",
    role: "moderator",
    access: "Check-in scanner and attendee lookup",
  },
  {
    name: "Ops Viewer",
    email: "viewer@example.com",
    role: "viewer",
    access: "Read-only live dashboard",
  },
];

export const scanRules: ScanRule[] = [
  { label: "Entry mode", value: "Check-in and checkout enabled" },
  { label: "Re-entry", value: "Allowed after checkout" },
  { label: "Cooldown", value: "Same scanner cannot rescan for 10 min" },
  { label: "Checkout", value: "Checkout-only scanner role supported" },
  { label: "Fallback", value: "Manual attendee number entry enabled" },
];
