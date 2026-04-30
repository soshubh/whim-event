create extension if not exists pgcrypto;

create type public.event_role as enum ('owner', 'admin', 'moderator', 'viewer');
create type public.webhook_payload_type as enum ('json', 'form_data', 'urlencoded');
create type public.lead_status as enum ('registered', 'checked_in', 'checked_out');
create type public.scan_action as enum ('check_in', 'check_out', 'scan');
create type public.scan_result as enum ('success', 'blocked', 'duplicate', 'not_found');

create schema if not exists private;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  created_at timestamptz not null default now()
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade,
  name text not null,
  slug text not null unique,
  starts_at timestamptz,
  timezone text not null default 'Asia/Kolkata',
  settings jsonb not null default '{
    "allow_reentry": true,
    "scan_cooldown_minutes": 10,
    "same_scanner_rescan_allowed": false,
    "email_on_registration": true,
    "email_on_check_in": false,
    "email_on_check_out": false
  }'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.event_members (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  email text not null,
  role public.event_role not null default 'viewer',
  invited_by uuid references auth.users(id) on delete set null,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  unique (event_id, email),
  unique (event_id, user_id)
);

create table public.webhooks (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  name text not null,
  slug text not null unique,
  accepted_payloads public.webhook_payload_type[] not null default array['json', 'form_data', 'urlencoded']::public.webhook_payload_type[],
  secret text not null default encode(gen_random_bytes(24), 'hex'),
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  webhook_id uuid references public.webhooks(id) on delete set null,
  attendee_number text not null,
  qr_token uuid not null default gen_random_uuid(),
  name text,
  email text,
  phone text,
  status public.lead_status not null default 'registered',
  payload jsonb not null default '{}'::jsonb,
  source text,
  registered_at timestamptz not null default now(),
  last_scan_at timestamptz,
  unique (event_id, attendee_number),
  unique (event_id, qr_token)
);

create table public.lead_field_labels (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  field_key text not null,
  label text not null,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  unique (event_id, field_key)
);

create table public.webhook_errors (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references public.events(id) on delete cascade,
  webhook_id uuid references public.webhooks(id) on delete set null,
  reason text not null,
  content_type text,
  payload_preview text,
  created_at timestamptz not null default now()
);

create table public.scan_logs (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  lead_id uuid references public.leads(id) on delete set null,
  scanned_by uuid references auth.users(id) on delete set null,
  action public.scan_action not null,
  result public.scan_result not null,
  note text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index events_owner_id_idx on public.events(owner_id);
create index event_members_user_id_idx on public.event_members(user_id);
create index event_members_event_id_idx on public.event_members(event_id);
create index webhooks_event_id_idx on public.webhooks(event_id);
create index leads_event_id_idx on public.leads(event_id);
create index leads_email_idx on public.leads(email);
create index leads_qr_token_idx on public.leads(qr_token);
create index leads_payload_gin_idx on public.leads using gin(payload);
create index scan_logs_event_id_created_at_idx on public.scan_logs(event_id, created_at desc);
create index webhook_errors_event_id_created_at_idx on public.webhook_errors(event_id, created_at desc);

create or replace function private.has_event_role(target_event_id uuid, allowed_roles public.event_role[])
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.event_members member
    where member.event_id = target_event_id
      and member.user_id = (select auth.uid())
      and member.role = any(allowed_roles)
  )
  or exists (
    select 1
    from public.events event
    where event.id = target_event_id
      and event.owner_id = (select auth.uid())
  );
$$;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger events_touch_updated_at
before update on public.events
for each row execute function public.touch_updated_at();

alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.event_members enable row level security;
alter table public.webhooks enable row level security;
alter table public.leads enable row level security;
alter table public.lead_field_labels enable row level security;
alter table public.webhook_errors enable row level security;
alter table public.scan_logs enable row level security;

create policy "Users can read own profile"
on public.profiles for select
to authenticated
using ((select auth.uid()) = id);

create policy "Users can update own profile"
on public.profiles for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

create policy "Users can create own profile"
on public.profiles for insert
to authenticated
with check ((select auth.uid()) = id);

create policy "Members can read events"
on public.events for select
to authenticated
using (private.has_event_role(id, array['owner', 'admin', 'moderator', 'viewer']::public.event_role[]));

create policy "Users can create owned events"
on public.events for insert
to authenticated
with check ((select auth.uid()) = owner_id);

create policy "Owners and admins can update events"
on public.events for update
to authenticated
using (private.has_event_role(id, array['owner', 'admin']::public.event_role[]))
with check (private.has_event_role(id, array['owner', 'admin']::public.event_role[]));

create policy "Members can read memberships"
on public.event_members for select
to authenticated
using (private.has_event_role(event_id, array['owner', 'admin', 'moderator', 'viewer']::public.event_role[]));

create policy "Owners and admins can manage memberships"
on public.event_members for all
to authenticated
using (private.has_event_role(event_id, array['owner', 'admin']::public.event_role[]))
with check (private.has_event_role(event_id, array['owner', 'admin']::public.event_role[]));

create policy "Members can read webhooks"
on public.webhooks for select
to authenticated
using (private.has_event_role(event_id, array['owner', 'admin', 'moderator', 'viewer']::public.event_role[]));

create policy "Owners and admins can manage webhooks"
on public.webhooks for all
to authenticated
using (private.has_event_role(event_id, array['owner', 'admin']::public.event_role[]))
with check (private.has_event_role(event_id, array['owner', 'admin']::public.event_role[]));

create policy "Members can read leads"
on public.leads for select
to authenticated
using (private.has_event_role(event_id, array['owner', 'admin', 'moderator', 'viewer']::public.event_role[]));

create policy "Owners and admins can manage leads"
on public.leads for all
to authenticated
using (private.has_event_role(event_id, array['owner', 'admin']::public.event_role[]))
with check (private.has_event_role(event_id, array['owner', 'admin']::public.event_role[]));

create policy "Moderators can update lead scan status"
on public.leads for update
to authenticated
using (private.has_event_role(event_id, array['owner', 'admin', 'moderator']::public.event_role[]))
with check (private.has_event_role(event_id, array['owner', 'admin', 'moderator']::public.event_role[]));

create policy "Members can read field labels"
on public.lead_field_labels for select
to authenticated
using (private.has_event_role(event_id, array['owner', 'admin', 'moderator', 'viewer']::public.event_role[]));

create policy "Owners and admins can manage field labels"
on public.lead_field_labels for all
to authenticated
using (private.has_event_role(event_id, array['owner', 'admin']::public.event_role[]))
with check (private.has_event_role(event_id, array['owner', 'admin']::public.event_role[]));

create policy "Members can read webhook errors"
on public.webhook_errors for select
to authenticated
using (private.has_event_role(event_id, array['owner', 'admin', 'moderator', 'viewer']::public.event_role[]));

create policy "Members can read scan logs"
on public.scan_logs for select
to authenticated
using (private.has_event_role(event_id, array['owner', 'admin', 'moderator', 'viewer']::public.event_role[]));

create policy "Moderators can create scan logs"
on public.scan_logs for insert
to authenticated
with check (private.has_event_role(event_id, array['owner', 'admin', 'moderator']::public.event_role[]));
