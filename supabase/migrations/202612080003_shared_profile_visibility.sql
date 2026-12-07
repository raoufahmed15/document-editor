drop policy if exists "users read collaborators profiles" on public.profiles;
create policy "users read collaborators profiles"
on public.profiles for select
to authenticated
using (
  id = auth.uid()
  or exists (
    select 1
    from public.document_shares s
    join public.documents d on d.id = s.document_id
    where d.owner_id = auth.uid()
      and s.shared_with_user_id = profiles.id
  )
  or exists (
    select 1
    from public.document_shares s
    join public.documents d on d.id = s.document_id
    where s.shared_with_user_id = auth.uid()
      and d.owner_id = profiles.id
  )
);
