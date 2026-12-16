-- =====================================================================
-- COCOA Reserva · esquema de Supabase
-- Ejecuta este archivo completo en Supabase → SQL Editor → New query.
-- Se puede volver a ejecutar: no borra datos existentes.
-- Después ejecuta seed.sql para cargar el catálogo.
-- =====================================================================

-- ------------------------------------------------------------ perfiles
-- Un perfil por cuenta de Supabase Auth. Lo crea el trigger de más abajo.
create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  email         text not null unique,
  name          text not null default '',
  role          text not null default 'student'
                check (role in ('student', 'professor', 'admin')),
  semester      integer check (semester between 1 and 12),
  subjects      text[] not null default '{}',
  usage_level   text not null default 'Medio',
  reliability   integer not null default 100 check (reliability between 0 and 100),
  incidents     jsonb not null default '[]'::jsonb,
  blocked_until date,
  created_at    timestamptz not null default now()
);

-- ------------------------------------------------------------ catálogo
create table if not exists public.resource_categories (
  key        text primary key,
  name_es    text not null,
  name_en    text not null,
  icon       text not null default 'box',
  sort_order integer not null default 0
);

create table if not exists public.resources (
  id              text primary key,
  kind            text not null check (kind in ('equipment', 'space')),
  category_key    text not null references public.resource_categories(key),
  name_es         text not null,
  name_en         text not null,
  description_es  text not null default '',
  description_en  text not null default '',
  image           text,
  gallery         jsonb,
  components      jsonb,               -- {"es": [...], "en": [...]} para kits
  capacity        integer,
  location        text not null default '',
  solo_profesores boolean not null default false,
  extended_hours  boolean not null default false,
  popular         boolean not null default false,
  legacy_id       integer,             -- id del producto o kit en EZRentOut
  sort_order      integer not null default 0,
  created_at      timestamptz not null default now()
);

create table if not exists public.resource_units (
  id          text primary key,
  resource_id text not null references public.resources(id) on delete cascade,
  label       text not null,
  status      text not null default 'available'
              check (status in ('available', 'maintenance', 'damaged', 'lost')),
  legacy_id   integer,                 -- "Asset #" de EZRentOut, si existe
  sort_order  integer not null default 0
);
create index if not exists resource_units_resource_idx on public.resource_units (resource_id);

-- ------------------------------------------------------------ reservas
create sequence if not exists public.order_number_seq start 1;

create table if not exists public.orders (
  id                  text primary key,             -- RES-0001
  user_id             uuid not null references public.profiles(id) on delete cascade,
  status              text not null default 'pending'
                      check (status in ('pending', 'approved', 'in_progress',
                                        'returned', 'rejected', 'cancelled')),
  from_date           date not null,
  from_time           text not null,
  to_date             date not null,
  to_time             text not null,
  items               jsonb not null default '[]'::jsonb,
  note                text not null default '',
  history             jsonb not null default '[]'::jsonb,
  rejection_reason    text not null default '',
  cancellation_reason text not null default '',
  created_at          timestamptz not null default now()
);
create index if not exists orders_user_idx on public.orders (user_id);
create index if not exists orders_status_idx on public.orders (status);

-- Bandeja de correos simulados que genera la app (aprobada, rechazada…).
create table if not exists public.notifications (
  id         text primary key,
  order_id   text,
  to_email   text not null,
  subject    text not null,
  body       text not null,
  type       text not null,
  created_at timestamptz not null default now()
);
create index if not exists notifications_to_idx on public.notifications (lower(to_email));

-- ------------------------------------------------------------ funciones
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Crea el perfil al registrar una cuenta en Supabase Auth. El rol se deduce
-- del correo; nunca se concede "admin" desde aquí.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_email text := lower(new.email);
  v_role  text := case when v_email like '%@usfq.edu.ec' then 'professor' else 'student' end;
begin
  insert into public.profiles (id, email, name, role, semester)
  values (
    new.id,
    v_email,
    coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), split_part(v_email, '@', 1)),
    v_role,
    case when v_role = 'student' then 1 end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Perfiles para cuentas creadas antes de instalar el trigger.
insert into public.profiles (id, email, name, role, semester)
select u.id,
       lower(u.email),
       coalesce(nullif(u.raw_user_meta_data ->> 'name', ''), split_part(lower(u.email), '@', 1)),
       case when lower(u.email) like '%@usfq.edu.ec' then 'professor' else 'student' end,
       case when lower(u.email) like '%@usfq.edu.ec' then null else 1 end
from auth.users u
where u.email is not null
on conflict (id) do nothing;

-- Número correlativo de solicitud (RES-0001, RES-0002…).
create or replace function public.next_order_id()
returns text
language sql volatile security definer set search_path = public
as $$
  select 'RES-' || lpad(nextval('public.order_number_seq')::text, 4, '0');
$$;

-- Horarios ocupados por reservas de otras personas. Los estudiantes no pueden
-- leer órdenes ajenas, pero la disponibilidad necesita saber qué unidades
-- están tomadas. Solo expone fechas y unidades, sin datos personales.
create or replace function public.booked_slots()
returns table (
  status    text,
  from_date date,
  from_time text,
  to_date   date,
  to_time   text,
  items     jsonb
)
language sql stable security definer set search_path = public
as $$
  select o.status, o.from_date, o.from_time, o.to_date, o.to_time,
         coalesce((
           select jsonb_agg(jsonb_build_object('resourceId', i ->> 'resourceId',
                                               'unitId', i ->> 'unitId'))
           from jsonb_array_elements(o.items) i
         ), '[]'::jsonb)
  from public.orders o
  where o.user_id <> auth.uid()
    and (o.status = 'in_progress'
         or (o.status = 'approved' and o.to_date >= current_date - 1));
$$;

-- Reglas que RLS no puede expresar: qué puede cambiar un usuario que no es
-- administrador en sus propias solicitudes.
create or replace function public.guard_orders()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  me public.profiles;
begin
  -- SQL Editor o service role: sin restricciones.
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;

  select * into me from public.profiles where id = auth.uid();

  if tg_op = 'INSERT' then
    if new.user_id <> auth.uid() then
      raise exception 'Solo puedes crear solicitudes a tu nombre.';
    end if;
    if new.status <> 'pending' then
      raise exception 'Una solicitud nueva debe quedar Pendiente.';
    end if;
    if me.blocked_until is not null and me.blocked_until >= current_date then
      raise exception 'Tu cuenta está bloqueada hasta %.', me.blocked_until;
    end if;
    if me.role = 'student' and exists (
      select 1
      from jsonb_array_elements(new.items) i
      join public.resources r on r.id = i ->> 'resourceId'
      where r.solo_profesores
    ) then
      raise exception 'La solicitud incluye recursos solo para profesores.';
    end if;
    new.created_at := now();
    return new;
  end if;

  -- UPDATE: el solicitante solo puede cancelar, y con una hora de anticipación.
  if old.status not in ('pending', 'approved')
     or new.status <> 'cancelled'
     or new.user_id <> old.user_id
     or new.items <> old.items
     or new.from_date <> old.from_date or new.from_time <> old.from_time
     or new.to_date <> old.to_date or new.to_time <> old.to_time
     or new.rejection_reason <> old.rejection_reason then
    raise exception 'Solo puedes cancelar tu solicitud.';
  end if;
  if ((old.from_date + old.from_time::time) at time zone 'America/Guayaquil') - now()
     < interval '1 hour' then
    raise exception 'Ya no se puede cancelar: falta menos de una hora para el retiro.';
  end if;
  return new;
end;
$$;

drop trigger if exists guard_orders on public.orders;
create trigger guard_orders
  before insert or update on public.orders
  for each row execute function public.guard_orders();

-- ------------------------------------------------------------ seguridad (RLS)
alter table public.profiles            enable row level security;
alter table public.resource_categories enable row level security;
alter table public.resources           enable row level security;
alter table public.resource_units      enable row level security;
alter table public.orders              enable row level security;
alter table public.notifications       enable row level security;

-- Perfiles: cada quien ve el suyo; bodega ve y edita todos.
drop policy if exists "perfiles: leer" on public.profiles;
create policy "perfiles: leer" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
drop policy if exists "perfiles: admin crea" on public.profiles;
create policy "perfiles: admin crea" on public.profiles for insert to authenticated
  with check (public.is_admin());
drop policy if exists "perfiles: admin edita" on public.profiles;
create policy "perfiles: admin edita" on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Catálogo: lectura para cualquier cuenta; escritura solo bodega.
do $$
declare t text;
begin
  foreach t in array array['resource_categories', 'resources', 'resource_units'] loop
    execute format('drop policy if exists "catalogo: leer" on public.%I', t);
    execute format('create policy "catalogo: leer" on public.%I for select to authenticated using (true)', t);
    execute format('drop policy if exists "catalogo: admin escribe" on public.%I', t);
    execute format('create policy "catalogo: admin escribe" on public.%I for all to authenticated '
                   || 'using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- Reservas: el solicitante ve y crea las suyas; bodega gestiona todas.
-- El trigger guard_orders limita qué puede cambiar el solicitante.
drop policy if exists "reservas: leer" on public.orders;
create policy "reservas: leer" on public.orders for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists "reservas: crear" on public.orders;
create policy "reservas: crear" on public.orders for insert to authenticated
  with check (user_id = auth.uid() or public.is_admin());
drop policy if exists "reservas: actualizar" on public.orders;
create policy "reservas: actualizar" on public.orders for update to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

-- Correos simulados: cada quien ve los suyos; bodega ve todos.
drop policy if exists "correos: leer" on public.notifications;
create policy "correos: leer" on public.notifications for select to authenticated
  using (public.is_admin() or lower(to_email) = lower(auth.jwt() ->> 'email'));
drop policy if exists "correos: crear" on public.notifications;
create policy "correos: crear" on public.notifications for insert to authenticated
  with check (
    public.is_admin()
    or lower(to_email) = lower(auth.jwt() ->> 'email')
    or type = 'cancelled_notice'
  );

-- Las funciones solo están disponibles para cuentas con sesión.
revoke execute on function public.next_order_id() from public, anon;
revoke execute on function public.booked_slots() from public, anon;
grant execute on function public.next_order_id() to authenticated;
grant execute on function public.booked_slots() to authenticated;
grant usage on sequence public.order_number_seq to authenticated;

-- Permisos de tabla. Los proyectos nuevos de Supabase ya no los dan solos:
-- sin ellos la API responde 403 aunque las políticas lo permitan. Se da a
-- "authenticated" solo lo que cubren las políticas de arriba (RLS sigue
-- filtrando las filas) y nada a "anon": la app exige iniciar sesión.
-- "service_role" lo usa la Edge Function admin-create-user en el servidor.
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.resource_categories, public.resources, public.resource_units to authenticated;
grant select, insert, update on public.orders to authenticated;
grant select, insert on public.notifications to authenticated;
grant select, insert, update, delete on public.profiles, public.resource_categories, public.resources,
  public.resource_units, public.orders, public.notifications to service_role;
