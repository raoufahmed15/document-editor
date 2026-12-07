create or replace function public.lookup_share_recipient(
  document_uuid uuid,
  recipient_email text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  recipient_uuid uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.documents
    where id = document_uuid
      and owner_id = auth.uid()
  ) then
    raise exception 'Only the document owner can look up share recipients'
      using errcode = '42501';
  end if;

  select id
    into recipient_uuid
    from public.profiles
    where pg_catalog.lower(pg_catalog.btrim(email)) =
      pg_catalog.lower(pg_catalog.btrim(recipient_email))
    limit 1;

  return recipient_uuid;
end;
$$;

revoke all on function public.lookup_share_recipient(uuid, text) from public;
grant execute on function public.lookup_share_recipient(uuid, text) to authenticated;

notify pgrst, 'reload schema';
