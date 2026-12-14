alter table public.properties add column revision integer not null default 1;

create function oikia_private.bump_property_revision() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.revision := old.revision + 1;
  return new;
end;
$$;
revoke all on function oikia_private.bump_property_revision() from public, anon, authenticated;
create trigger property_revision before update on public.properties
for each row execute function oikia_private.bump_property_revision();

grant insert (slug,details,published), update (details,published) on public.properties to authenticated;
grant usage on sequence public.properties_id_seq to authenticated;
create policy crm_property_read on public.properties for select to authenticated
using ((select oikia_private.is_crm_staff()));
create policy crm_property_insert on public.properties for insert to authenticated
with check ((select oikia_private.is_crm_staff()));
create policy crm_property_update on public.properties for update to authenticated
using ((select oikia_private.is_crm_staff()))
with check ((select oikia_private.is_crm_staff()));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('property-photos','property-photos',false,3145728,array['image/jpeg']);

create policy crm_photo_insert on storage.objects for insert to authenticated
with check (bucket_id='property-photos' and name ~ '^[0-9a-f-]{36}[.]jpg$'
  and (select oikia_private.is_crm_staff()));
create policy crm_photo_read on storage.objects for select to authenticated
using (bucket_id='property-photos' and (select oikia_private.is_crm_staff()));
create policy catalog_photo_read on storage.objects for select to anon
using (bucket_id='property-photos' and exists (
  select 1 from public.properties p where p.published and (
    p.details->>'image' = '/api/property-photos/' || storage.objects.name
    or (p.details->'gallery') ? ('/api/property-photos/' || storage.objects.name)
  )
));
create policy crm_photo_remove_unused on storage.objects for delete to authenticated
using (bucket_id='property-photos' and (select oikia_private.is_crm_staff())
  and not exists (
    select 1 from public.properties p where
      p.details->>'image' = '/api/property-photos/' || storage.objects.name
      or (p.details->'gallery') ? ('/api/property-photos/' || storage.objects.name)
  ));
