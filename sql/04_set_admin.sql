-- Asigna admin a un correo de este proyecto (Villa Las Flores)
-- 1) Crea el usuario en Authentication → Users
-- 2) Reemplaza ADMIN_EMAIL y ADMIN_NAME abajo
-- 3) Pega en SQL Editor → Run

-- Asegura columnas que puede que existan del schema viejo
alter table public.profiles add column if not exists name text;
alter table public.profiles add column if not exists nombre text;
alter table public.profiles add column if not exists activo boolean default true;

-- is_admin acepta admin y administrador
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

-- >>> edita estos dos valores <<<
-- ADMIN_EMAIL / ADMIN_NAME

update public.profiles p
set
  rol = 'admin',
  name = 'ADMIN_NAME',
  nombre = 'ADMIN_NAME',
  activo = true
from auth.users u
where p.id = u.id
  and lower(u.email) = lower('ADMIN_EMAIL');

insert into public.profiles (id, name, nombre, rol, activo)
select u.id, 'ADMIN_NAME', 'ADMIN_NAME', 'admin', true
from auth.users u
where lower(u.email) = lower('ADMIN_EMAIL')
  and not exists (select 1 from public.profiles p where p.id = u.id);

select u.email, p.nombre, p.name, p.rol, p.activo, p.id
from auth.users u
left join public.profiles p on p.id = u.id
where lower(u.email) = lower('ADMIN_EMAIL');
