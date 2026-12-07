create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 200),
  content jsonb not null default '{"type":"doc","content":[{"type":"paragraph"}]}',
  owner_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.document_shares (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  shared_with_user_id uuid not null references public.profiles(id) on delete cascade,
  permission text not null check (permission in ('viewer', 'editor')),
  created_at timestamptz not null default now(),
  unique(document_id, shared_with_user_id)
);

create index if not exists documents_owner_idx on public.documents(owner_id);
create index if not exists documents_updated_idx on public.documents(updated_at desc);
create index if not exists shares_document_idx on public.document_shares(document_id);
create index if not exists shares_user_idx on public.document_shares(shared_with_user_id);

alter table public.profiles enable row level security;
alter table public.documents enable row level security;
alter table public.document_shares enable row level security;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, email, full_name)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data->>'full_name', null))
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users for each row execute procedure public.handle_new_user();

insert into public.profiles(id, email, full_name)
select id, coalesce(email,''), coalesce(raw_user_meta_data->>'full_name', null)
from auth.users
on conflict (id) do update set email = excluded.email;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists documents_set_updated_at on public.documents;
create trigger documents_set_updated_at
before update on public.documents
for each row execute procedure public.set_updated_at();

create or replace function public.document_permission(document_uuid uuid)
returns text language sql stable security definer set search_path = public as $$
  select case
    when d.owner_id = auth.uid() then 'owner'
    else s.permission
  end
  from public.documents d
  left join public.document_shares s
    on s.document_id = d.id and s.shared_with_user_id = auth.uid()
  where d.id = document_uuid
  limit 1;
$$;

create policy "users read own profile"
on public.profiles for select
to authenticated
using (id = auth.uid());

create policy "users read documents they own or share"
on public.documents for select
to authenticated
using (owner_id = auth.uid() or public.document_permission(id) in ('viewer','editor'));

create policy "users create documents"
on public.documents for insert
to authenticated
with check (owner_id = auth.uid());

create policy "owners and editors update documents"
on public.documents for update
to authenticated
using (public.document_permission(id) in ('owner','editor'))
with check (public.document_permission(id) in ('owner','editor'));

create policy "owners delete documents"
on public.documents for delete
to authenticated
using (owner_id = auth.uid());

create policy "owners read shares"
on public.document_shares for select
to authenticated
using (
  shared_with_user_id = auth.uid()
  or exists (select 1 from public.documents d where d.id = document_id and d.owner_id = auth.uid())
);

create policy "owners create shares"
on public.document_shares for insert
to authenticated
with check (
  exists (select 1 from public.documents d where d.id = document_id and d.owner_id = auth.uid())
);

create policy "owners update shares"
on public.document_shares for update
to authenticated
using (
  exists (select 1 from public.documents d where d.id = document_id and d.owner_id = auth.uid())
)
with check (
  exists (select 1 from public.documents d where d.id = document_id and d.owner_id = auth.uid())
);

create policy "owners delete shares"
on public.document_shares for delete
to authenticated
using (
  exists (select 1 from public.documents d where d.id = document_id and d.owner_id = auth.uid())
);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.documents to authenticated;
grant select, insert, update, delete on public.document_shares to authenticated;
grant select, update on public.profiles to authenticated;
