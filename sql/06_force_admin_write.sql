-- Si aún no deja guardar lotes / dólar / apartados, corre esto.
-- SQL Editor → Run and enable RLS

notify pgrst, 'reload schema';

-- Asegura que admin (y cualquier admin) pueda escribir TODO en docs
drop policy if exists docs_admin_all on public.docs;
create policy docs_admin_all on public.docs
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Recrea write para colaborador / asesor (por si faltaba)
drop policy if exists docs_write on public.docs;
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

drop policy if exists docs_select on public.docs;
create policy docs_select on public.docs
  for select to authenticated
  using (
    public.is_admin()
    or public.my_role() in ('colaborador', 'asesor')
  );

-- Confirma rol admin de admin
update public.profiles p
set rol = 'admin', activo = true
from auth.users u
where p.id = u.id
  and lower(u.email) in ('ADMIN_EMAIL', 'ADMIN_EMAIL_2');

-- Verifica
select u.email, p.rol, p.activo, public.is_admin() as soy_admin_ahora
from auth.users u
join public.profiles p on p.id = u.id
where lower(u.email) in ('ADMIN_EMAIL', 'ADMIN_EMAIL_2');

notify pgrst, 'reload schema';
