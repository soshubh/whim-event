insert into public.events (
  owner_id,
  name,
  slug,
  starts_at
)
values (
  null,
  'Founders Meetup 2026',
  'founders-meetup-2026',
  '2026-05-12 10:00:00+05:30'
)
on conflict (slug) do update
set name = excluded.name
returning id;

insert into public.webhooks (
  event_id,
  name,
  slug,
  accepted_payloads
)
select
  events.id,
  'Website registration',
  'evt_fm26_primary',
  array['json', 'form_data', 'urlencoded']::public.webhook_payload_type[]
from public.events
where events.slug = 'founders-meetup-2026'
on conflict (slug) do update
set
  name = excluded.name,
  accepted_payloads = excluded.accepted_payloads,
  is_active = true;
