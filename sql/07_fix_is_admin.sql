-- El "soy_admin_ahora = false" en SQL Editor es NORMAL:
-- is_admin() mira auth.uid() de QUIEN está conectado.
-- En el SQL Editor no hay sesión de admin, por eso sale false.
-- Este script recrea las funciones y verifica el perfil real.

notify pgrst, 'reload schema';

create or replace function public.my_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when auth.uid() is null then 'anon'
    when lower(coalesce((select rol::text from public.profiles where id = auth.uid()), ''))
      in ('admin', 'administrador', 'owner', 'editor') then 'admin'
    when coalesce((select activo from public.profiles where id = auth.uid()), true) = false then 'pendiente'
    when lower(coalesce((select rol::text from public.profiles where id = auth.uid()), ''))
      in ('pendiente', 'pending', '') then 'pendiente'
    when lower(coalesce((select rol::text from public.profiles where id = auth.uid()), ''))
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

-- Helper para verificar un usuario SIN necesitar su sesión
create or replace function public.role_of(uid uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when lower(coalesce((select rol::text from public.profiles where id = uid), ''))
      in ('admin', 'administrador', 'owner', 'editor') then 'admin'
    when coalesce((select activo from public.profiles where id = uid), true) = false then 'pendiente'
    when lower(coalesce((select rol::text from public.profiles where id = uid), ''))
      in ('pendiente', 'pending', '') then 'pendiente'
    when lower(coalesce((select rol::text from public.profiles where id = uid), ''))
      in ('asesor', 'vendedor') then 'asesor'
    else 'colaborador'
  end;
$$;

grant execute on function public.my_role() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.role_of(uuid) to authenticated;

-- Asegura admin de admin (ambos correos por si acaso)
update public.profiles p
set rol = 'admin', activo = true
from auth.users u
where p.id = u.id
  and lower(u.email) in ('ADMIN_EMAIL', 'ADMIN_EMAIL_2');

-- Políticas de escritura (admin puede todo)
drop policy if exists docs_admin_all on public.docs;
create policy docs_admin_all on public.docs
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists docs_select on public.docs;
create policy docs_select on public.docs
  for select to authenticated
  using (
    public.is_admin()
    or public.my_role() in ('colaborador', 'asesor')
  );

drop policy if exists docs_write on public.docs;
create policy docs_write on public.docs
  for all to authenticated
  using (
    public.is_admin()
    or (public.my_role() = 'colaborador' and collection <> 'egresos')
    or (
      public.my_role() = 'asesor'
      and collection in ('prospectos', 'solicitudes', 'clientes', 'contratos', 'pagos', 'auditoria', 'lotes')
    )
  )
  with check (
    public.is_admin()
    or (public.my_role() = 'colaborador' and collection <> 'egresos')
    or (
      public.my_role() = 'asesor'
      and collection in ('prospectos', 'solicitudes', 'clientes', 'contratos', 'pagos', 'auditoria', 'lotes')
    )
  );

notify pgrst, 'reload schema';

-- VERIFICACIÓN CORRECTA (no uses is_admin() aquí; usa role_of)
select
  u.email,
  p.rol,
  p.activo,
  public.role_of(p.id) as rol_efectivo,
  (public.role_of(p.id) = 'admin') as sera_admin_al_entrar
from auth.users u
join public.profiles p on p.id = u.id
where lower(u.email) in ('ADMIN_EMAIL', 'ADMIN_EMAIL_2');
