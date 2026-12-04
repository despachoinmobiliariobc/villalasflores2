-- FIX 3: profiles.rol es un ENUM (rol_app) que no tiene "admin"
-- Solución: convertir rol a TEXT y terminar el schema.
-- Pega TODO esto en SQL Editor → Run

-- 1) Suelta default/check que dependan del enum
alter table public.profiles alter column rol drop default;

do $$
declare
  r record;
begin
  for r in
    select c.conname
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public' and t.relname = 'profiles' and c.contype = 'c'
  loop
    execute format('alter table public.profiles drop constraint %I', r.conname);
  end loop;
end $$;

-- 2) Enum → text (usa el valor actual del enum como texto)
alter table public.profiles
  alter column rol type text using rol::text;

alter table public.profiles
  alter column rol set default 'colaborador';

alter table public.profiles
  alter column rol set not null;

-- Normaliza valores viejos si los hay
update public.profiles set rol = 'admin'
  where lower(rol) in ('admin', 'administrador', 'owner', 'editor');
update public.profiles set rol = 'asesor'
  where lower(rol) in ('asesor', 'vendedor', 'agent');
update public.profiles set rol = 'colaborador'
  where rol is null or rol not in ('admin', 'colaborador', 'asesor');

alter table public.profiles
  add constraint profiles_rol_check check (rol in ('admin', 'colaborador', 'asesor'));

-- Columnas que puedan faltar
alter table public.profiles add column if not exists name text not null default '';
alter table public.profiles add column if not exists asesor_id text;
alter table public.profiles add column if not exists created_at timestamptz not null default now();

-- 3) Tablas app
create table if not exists public.docs (
  collection text not null,
  id text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (collection, id)
);

create index if not exists docs_collection_idx on public.docs (collection);
create index if not exists docs_updated_idx on public.docs (updated_at desc);
create index if not exists docs_data_asesor_idx on public.docs ((data->>'asesorId'));
create index if not exists docs_data_ts_idx on public.docs (((data->>'ts')::bigint) desc);

create table if not exists public.locks (
  collection text not null,
  id text not null,
  holder text not null,
  expires_at timestamptz not null,
  primary key (collection, id)
);

-- 4) Funciones / trigger
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  n int;
  r text;
begin
  select count(*) into n from public.profiles;
  r := case when n = 0 then 'admin' else 'colaborador' end;
  insert into public.profiles (id, name, rol)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1), ''),
    r
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.my_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select rol from public.profiles where id = auth.uid()), 'colaborador');
$$;

create or replace function public.my_asesor_id()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select asesor_id from public.profiles where id = auth.uid()), '');
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.my_role() = 'admin';
$$;

create or replace function public.try_lock(p_collection text, p_id text, p_holder text, p_ttl_ms int)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  ok boolean := false;
begin
  delete from public.locks where expires_at < now();
  insert into public.locks (collection, id, holder, expires_at)
  values (p_collection, p_id, p_holder, now() + make_interval(secs => greatest(1, p_ttl_ms) / 1000.0))
  on conflict (collection, id) do update
    set holder = excluded.holder,
        expires_at = excluded.expires_at
    where locks.expires_at < now() or locks.holder = excluded.holder;
  select exists (
    select 1 from public.locks
    where collection = p_collection and id = p_id and holder = p_holder and expires_at > now()
  ) into ok;
  return ok;
end;
$$;

-- 5) RLS
alter table public.profiles enable row level security;
alter table public.docs enable row level security;
alter table public.locks enable row level security;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated using (true);

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

drop policy if exists profiles_admin_insert on public.profiles;
create policy profiles_admin_insert on public.profiles
  for insert to authenticated
  with check (public.is_admin() or id = auth.uid());

drop policy if exists docs_select on public.docs;
create policy docs_select on public.docs
  for select to authenticated
  using (
    public.is_admin()
    or public.my_role() = 'colaborador'
    or collection in ('config', 'lotes', 'asesores', 'tc', 'auditoria')
    or (
      public.my_role() = 'asesor'
      and public.my_asesor_id() <> ''
      and (
        (collection in ('contratos', 'solicitudes', 'prospectos', 'comisiones')
          and coalesce(data->>'asesorId', '') = public.my_asesor_id())
        or collection in ('clientes', 'pagos', 'cortes')
      )
    )
  );

drop policy if exists docs_write on public.docs;
create policy docs_write on public.docs
  for all to authenticated
  using (
    public.is_admin()
    or (public.my_role() = 'colaborador' and collection not in ('egresos'))
    or (public.my_role() = 'asesor' and collection in ('prospectos', 'solicitudes', 'clientes', 'contratos', 'pagos', 'auditoria'))
  )
  with check (
    public.is_admin()
    or (public.my_role() = 'colaborador' and collection not in ('egresos'))
    or (public.my_role() = 'asesor' and collection in ('prospectos', 'solicitudes', 'clientes', 'contratos', 'pagos', 'auditoria'))
  );

drop policy if exists locks_all on public.locks;
create policy locks_all on public.locks
  for all to authenticated using (true) with check (true);

grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.docs to authenticated;
grant select, insert, update, delete on public.locks to authenticated;
grant execute on function public.try_lock(text, text, text, int) to authenticated;
grant execute on function public.my_role() to authenticated;
grant execute on function public.my_asesor_id() to authenticated;
grant execute on function public.is_admin() to authenticated;

do $$
begin
  begin
    alter publication supabase_realtime add table public.docs;
  exception when duplicate_object then null;
  end;
end $$;

-- 6) Storage
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'archivos', 'archivos', false, 20971520,
  null
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists archivos_read on storage.objects;
create policy archivos_read on storage.objects
  for select to authenticated using (bucket_id = 'archivos');

drop policy if exists archivos_write on storage.objects;
create policy archivos_write on storage.objects
  for insert to authenticated with check (bucket_id = 'archivos');

drop policy if exists archivos_update on storage.objects;
create policy archivos_update on storage.objects
  for update to authenticated using (bucket_id = 'archivos');

drop policy if exists archivos_delete on storage.objects;
create policy archivos_delete on storage.objects
  for delete to authenticated using (bucket_id = 'archivos');

insert into public.docs (collection, id, data)
values ('config', 'desarrollo', '{}'::jsonb)
on conflict do nothing;
