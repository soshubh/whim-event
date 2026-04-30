# EventHook

EventHook is a webhook-powered event operations platform. Event owners create one or more webhook endpoints, paste them into external registration forms, and manage incoming leads, QR codes, check-ins, checkouts, members, and scan rules from one dashboard.

## Current MVP

- Next.js App Router UI shell
- Component-based dashboard sections
- Multiple webhook source model
- Dynamic key-value field display
- Lead and attendee table
- Role/member access model
- Scanner rules surface
- Webhook route handler for JSON, form-data, and URL encoded payloads

## Webhook Contract

Send key-value data only:

```bash
curl -X POST http://localhost:3000/api/webhooks/evt_fm26_primary \
  -H "Content-Type: application/json" \
  -d '{"full_name":"Aarav Mehta","email":"aarav@example.com","ticket_type":"VIP"}'
```

Unsupported raw text or empty payloads return a structured webhook error.

## Database Recommendation

Use Supabase Postgres for the first version. It has a usable free tier, relational tables for events and permissions, `jsonb` for raw webhook payloads, realtime channels for dashboard updates, and row-level security for event-level access.

Neon Postgres is also a good free database, but Supabase gives more product infrastructure upfront for this app.

See [docs/supabase-setup.md](docs/supabase-setup.md) and [supabase/schema.sql](supabase/schema.sql) to start the database.

For local testing, run [supabase/seed-dev.sql](supabase/seed-dev.sql) after the schema to create the first event webhook.

## Email

Use Brevo transactional email for QR delivery and scan notifications.

## Run

```bash
npm run dev
npm run lint
npm run build
```
