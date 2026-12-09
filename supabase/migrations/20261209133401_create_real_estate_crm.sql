create table public.crm_staff (
  id uuid primary key references auth.users on delete cascade,
  name text not null check (char_length(name) between 2 and 100)
);

create table public.crm_contacts (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(btrim(email)) and char_length(email) between 3 and 254),
  name text not null check (char_length(name) between 2 and 201),
  phone text check (char_length(phone) <= 32),
  preferred_area text check (char_length(preferred_area) <= 100),
  budget numeric(12,2) check (budget >= 0),
  created_at timestamptz not null default now()
);

create table public.crm_leads (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references public.crm_contacts,
  property_id integer references public.properties on delete set null,
  property_reference text,
  reason text not null check (reason in ('viewing', 'property-search', 'property-listing', 'investment', 'other')),
  message text not null check (char_length(message) between 5 and 3000),
  stage text not null default 'new' check (stage in ('new', 'contacted', 'viewing', 'offer', 'won', 'closed')),
  assignee_id uuid references public.crm_staff on delete set null,
  created_at timestamptz not null default now()
);

create table public.crm_activities (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.crm_leads on delete cascade,
  author_id uuid default auth.uid() references auth.users on delete set null,
  kind text not null check (kind in ('note', 'call', 'email', 'follow-up', 'viewing')),
  details text not null check (char_length(details) between 1 and 2000),
  due_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  check (kind not in ('follow-up', 'viewing') or due_at is not null)
);

create table public.crm_offers (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.crm_leads on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'withdrawn')),
  created_at timestamptz not null default now()
);

create table public.crm_stage_history (
  id bigint generated always as identity primary key,
  lead_id uuid not null references public.crm_leads on delete cascade,
  actor_id uuid references auth.users on delete set null,
  from_stage text not null,
  to_stage text not null,
  changed_at timestamptz not null default now()
);

create index crm_leads_contact_idx on public.crm_leads(contact_id);
create index crm_leads_property_idx on public.crm_leads(property_id);
create index crm_leads_assignee_idx on public.crm_leads(assignee_id);
create index crm_activities_lead_idx on public.crm_activities(lead_id);
create index crm_activities_due_idx on public.crm_activities(due_at) where completed_at is null;
create index crm_offers_lead_idx on public.crm_offers(lead_id);
create index crm_stage_history_lead_idx on public.crm_stage_history(lead_id);

create schema if not exists oikia_private;
revoke all on schema oikia_private from public, anon, authenticated;
grant usage on schema oikia_private to authenticated;

create function oikia_private.is_crm_staff() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.crm_staff where id = (select auth.uid())) $$;
revoke all on function oikia_private.is_crm_staff() from public, anon;
grant execute on function oikia_private.is_crm_staff() to authenticated;

do $$
declare table_name text;
begin
  foreach table_name in array array['crm_staff','crm_contacts','crm_leads','crm_activities','crm_offers','crm_stage_history']
  loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('revoke all on table public.%I from public, anon, authenticated', table_name);
    execute format('grant select on table public.%I to authenticated', table_name);
    execute format('create policy staff_read on public.%I for select to authenticated using ((select oikia_private.is_crm_staff()))', table_name);
  end loop;
  foreach table_name in array array['crm_contacts','crm_leads','crm_activities','crm_offers']
  loop
    execute format('create policy staff_update on public.%I for update to authenticated using ((select oikia_private.is_crm_staff())) with check ((select oikia_private.is_crm_staff()))', table_name);
  end loop;
  foreach table_name in array array['crm_activities','crm_offers']
  loop
    execute format('create policy staff_insert on public.%I for insert to authenticated with check ((select oikia_private.is_crm_staff()))', table_name);
  end loop;
end $$;

grant update (phone, name, preferred_area, budget) on public.crm_contacts to authenticated;
grant update (stage, assignee_id) on public.crm_leads to authenticated;
grant insert (lead_id, kind, details, due_at), update (completed_at) on public.crm_activities to authenticated;
grant insert (lead_id, amount), update (status) on public.crm_offers to authenticated;

create function oikia_private.audit_crm_stage() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if old.stage is distinct from new.stage then
    insert into public.crm_stage_history(lead_id, actor_id, from_stage, to_stage)
    values (new.id, auth.uid(), old.stage, new.stage);
  end if;
  return new;
end $$;
revoke all on function oikia_private.audit_crm_stage() from public, anon, authenticated;
create trigger crm_audit_stage after update of stage on public.crm_leads
  for each row execute function oikia_private.audit_crm_stage();

create function public.capture_crm_enquiry(
  request_id uuid, contact_email text, contact_name text, contact_phone text,
  requested_property integer, reference text, request_reason text, request_message text
) returns uuid language plpgsql security invoker set search_path = ''
as $$
declare matched_contact uuid;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(request_id::text, 0));
  if exists (select 1 from public.crm_leads where id = request_id) then return request_id; end if;
  insert into public.crm_contacts(email, name, phone)
  values (lower(btrim(contact_email)), contact_name, nullif(contact_phone, ''))
  on conflict (email) do update set email = excluded.email
  returning id into matched_contact;
  insert into public.crm_leads(id, contact_id, property_id, property_reference, reason, message)
  values (request_id, matched_contact, requested_property, reference, request_reason, request_message);
  return request_id;
end $$;
revoke all on function public.capture_crm_enquiry(uuid,text,text,text,integer,text,text,text) from public, anon, authenticated;
grant execute on function public.capture_crm_enquiry(uuid,text,text,text,integer,text,text,text) to service_role;
grant select, insert, update on public.crm_contacts to service_role;
grant select, insert on public.crm_leads to service_role;
