-- Permisos de escritura + registro de cuentas (pendiente hasta que el admin apruebe)
-- SQL Editor → New query → pega TODO → Run → Run and enable RLS

notify pgrst, 'reload schema';

-- Quitar índice que puede rechazar inserts si "ts" no es un entero
drop index if exists public.docs_data_ts_idx;

alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists nombre text;
alter table public.profiles add column if not exists apellidos text;
alter table public.profiles add column if not exists name text;
alter table public.profiles add column if not exists asesor_id text;
alter table public.profiles add column if not exists activo boolean default true;
alter table public.profiles add column if not exists created_at timestamptz default now();

alter table public.profiles drop constraint if exists profiles_rol_check;
alter table public.profiles drop constraint if exists profiles_role_check;

update public.profiles set rol = 'admin'
  where lower(coalesce(rol, '')) in ('admin', 'administrador', 'owner', 'editor');
update public.profiles set rol = 'asesor'
  where lower(coalesce(rol, '')) in ('asesor', 'vendedor');
update public.profiles set rol = 'pendiente'
  where lower(coalesce(rol, '')) in ('pendiente', 'pending');
update public.profiles set rol = 'colaborador'
  where rol is null or rol not in ('admin', 'colaborador', 'asesor', 'pendiente');
update public.profiles set activo = true where activo is null;
update public.profiles set activo = true where rol = 'admin';

alter table public.profiles
  add constraint profiles_rol_check check (rol in ('admin', 'colaborador', 'asesor', 'pendiente'));

-- Copia email desde auth.users donde falte
update public.profiles p
set email = u.email
from auth.users u
where p.id = u.id and (p.email is null or p.email = '');

create or replace function public.my_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when lower(coalesce((select rol from public.profiles where id = auth.uid()), ''))
      in ('admin', 'administrador', 'owner', 'editor') then 'admin'
    when coalesce((select activo from public.profiles where id = auth.uid()), false) = false
      then 'pendiente'
    when lower(coalesce((select rol from public.profiles where id = auth.uid()), ''))
      in ('pendiente', 'pending', '') then 'pendiente'
    when lower(coalesce((select rol from public.profiles where id = auth.uid()), ''))
      in ('asesor', 'vendedor') then 'asesor'
    else 'colaborador'
  end;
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

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  n int;
  r text;
  nom text;
  aps text;
begin
  select count(*) into n from public.profiles;
  r := case when n = 0 then 'admin' else 'pendiente' end;
  nom := coalesce(new.raw_user_meta_data->>'nombre', new.raw_user_meta_data->>'name', '');
  aps := coalesce(new.raw_user_meta_data->>'apellidos', '');
  insert into public.profiles (id, email, nombre, apellidos, name, rol, activo)
  values (
    new.id,
    new.email,
    nom,
    aps,
    trim(both ' ' from nom || ' ' || aps),
    r,
    r = 'admin'
  )
  on conflict (id) do update set
    email = excluded.email,
    nombre = coalesce(nullif(excluded.nombre, ''), public.profiles.nombre),
    apellidos = coalesce(nullif(excluded.apellidos, ''), public.profiles.apellidos),
    name = coalesce(nullif(excluded.name, ''), public.profiles.name);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Políticas: el admin puede leer y escribir todo. Pendientes no.
alter table public.docs enable row level security;
alter table public.profiles enable row level security;
alter table public.locks enable row level security;

drop policy if exists docs_select on public.docs;
drop policy if exists docs_write on public.docs;
drop policy if exists docs_admin_all on public.docs;

create policy docs_admin_all on public.docs
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy docs_select on public.docs
  for select to authenticated
  using (
    public.my_role() in ('colaborador', 'asesor')
    and collection <> 'egresos'
  );

create policy docs_write on public.docs
  for all to authenticated
  using (
    (public.my_role() = 'colaborador' and collection <> 'egresos')
    or (
      public.my_role() = 'asesor'
      and collection in ('prospectos', 'solicitudes', 'clientes', 'contratos', 'pagos', 'auditoria', 'lotes')
    )
  )
  with check (
    (public.my_role() = 'colaborador' and collection <> 'egresos')
    or (
      public.my_role() = 'asesor'
      and collection in ('prospectos', 'solicitudes', 'clientes', 'contratos', 'pagos', 'auditoria', 'lotes')
    )
  );

drop policy if exists profiles_select on public.profiles;
drop policy if exists profiles_update_self on public.profiles;
drop policy if exists profiles_admin_insert on public.profiles;

create policy profiles_select on public.profiles
  for select to authenticated
  using (true);

create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

create policy profiles_admin_insert on public.profiles
  for insert to authenticated
  with check (public.is_admin() or id = auth.uid());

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

grant usage on schema public to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.docs to authenticated;
grant select, insert, update, delete on public.locks to authenticated;
grant execute on function public.my_role() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.try_lock(text, text, text, int) to authenticated;

notify pgrst, 'reload schema';
