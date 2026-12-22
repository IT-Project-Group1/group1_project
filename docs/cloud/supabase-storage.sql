-- PREPARATION ONLY: review and approve before running in group1-testing.
-- Firebase is the sole identity provider. Firebase UIDs are TEXT, not UUIDs.
begin;
create table if not exists public.upload_grants (
  id text primary key,
  owner_uid text not null,
  bucket_id text not null check (bucket_id in ('project-images','supporting-documents')),
  object_name text not null,
  content_type text not null check (content_type in ('application/pdf','image/jpeg','image/png','image/webp')),
  max_bytes bigint not null check (max_bytes between 12 and 10485760),
  expires_at timestamptz not null,
  unique(bucket_id, object_name)
);
alter table public.upload_grants enable row level security;
revoke all on public.upload_grants from public, anon, authenticated;
grant all on public.upload_grants to service_role;
-- No client SELECT policies on grants. SECURITY DEFINER exposes only a boolean.
create or replace function public.has_upload_grant(bucket text, object_path text, metadata jsonb)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(
    auth.jwt()->>'iss' = 'https://securetoken.google.com/group1-testing'
    and auth.jwt()->>'aud' = 'group1-testing'
    and auth.jwt()->>'role' = 'authenticated'
    and auth.jwt()->>'app_role' in ('participant','organiser')
    and exists (
      select 1 from public.upload_grants g
      where g.owner_uid = auth.jwt()->>'sub'
        and g.bucket_id = bucket and g.object_name = object_path
        and g.expires_at > now()
        and g.content_type = metadata->>'mimetype'
        -- Standard-upload permission probes supply contentLength; completed
        -- objects supply size. Deny missing/malformed lengths in either phase.
        and case
          when coalesce(metadata->>'size', metadata->>'contentLength') ~ '^[0-9]{1,8}$'
          then coalesce(metadata->>'size', metadata->>'contentLength')::bigint between 12 and g.max_bytes
          else false
        end
    ), false);
$$;
revoke all on function public.has_upload_grant(text,text,jsonb) from public;
grant execute on function public.has_upload_grant(text,text,jsonb) to authenticated;
drop policy if exists "exact unexpired Firebase upload" on storage.objects;
create policy "exact unexpired Firebase upload" on storage.objects
for insert to authenticated
with check (public.has_upload_grant(bucket_id, name, metadata));
-- Deliberately NO client SELECT, UPDATE, DELETE, listing or upsert policy.
-- Server checks Firestore before issuing a 60-second evidence download URL.
-- Inspect and remove any older permissive storage policies before applying.
commit;
