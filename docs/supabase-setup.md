# Supabase Setup

## 1. Create Project

Create a Supabase project, then copy these values into `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SERVICE_ROLE_KEY=
BREVO_API_KEY=
BREVO_FROM_EMAIL=
BREVO_FROM_NAME=EventHook
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Use the publishable key in browser/client code. If your Supabase dashboard only shows the legacy anon key, paste that value into `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for now. Use the service role key only in server routes such as webhook ingestion.

## 2. Run Schema

Open Supabase SQL Editor and run:

```sql
-- paste supabase/schema.sql
```

Then run the dev seed:

```sql
-- paste supabase/seed-dev.sql
```

That creates the first event and this test webhook:

```txt
http://localhost:3000/api/webhooks/evt_fm26_primary
```

This creates:

- profiles
- events
- event_members
- webhooks
- leads
- lead_field_labels
- webhook_errors
- scan_logs
- RLS policies for event-level access

## 3. Install Packages

```bash
npm install @supabase/supabase-js @supabase/ssr qrcode
npm install -D @types/qrcode
```

Use `@supabase/ssr` for Auth/session helpers in Next.js App Router, `@supabase/supabase-js` for server and browser clients, and `qrcode` for generating QR images.

These files are already prepared in this repo:

- `lib/supabase/client.ts` for Client Components
- `lib/supabase/server.ts` for Server Components, Server Actions, and Route Handlers
- `lib/supabase/admin.ts` for service-role server operations
- `lib/supabase/proxy.ts` and `proxy.ts` for session refresh

## 4. First Product Flow

1. User signs up with Supabase Auth.
2. App creates a profile row.
3. User creates an event.
4. App creates an owner event member row.
5. Owner creates one or more webhooks.
6. External form posts key-value data to `/api/webhooks/[webhookSlug]`.
7. Server validates payload, inserts lead, stores raw `payload`, generates `qr_token`, and sends QR email through Brevo.
8. Moderators scan QR or enter attendee number.
9. App writes scan logs and updates lead status.

## 5. Important Data Rules

- Store complete submitted data in `leads.payload` as `jsonb`.
- Also copy important values into columns: `name`, `email`, `phone`, `attendee_number`, `qr_token`, `status`.
- Store invalid submissions in `webhook_errors`.
- Never expose `SUPABASE_SERVICE_ROLE_KEY` to client components.
- Keep all event access through event membership roles.

## 6. Recommended Auth Timing

Add login before real user data goes live. Without Auth, every dashboard action would need to use temporary mock ownership, and you will rewrite access logic later.

For the first real implementation, use:

- Email/password login
- Magic link later if needed
- Event-level roles in `event_members`
- RLS enabled from day one

## 7. Brevo Email Events

Send emails from server routes only:

- Registration: QR email
- Check-in: optional confirmation
- Checkout: optional confirmation or thank-you

Keep email settings inside `events.settings` until template management becomes complex enough for a separate table.
