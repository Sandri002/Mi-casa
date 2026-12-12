-- ============================================================
-- Mi casa · instalación en Supabase
-- Usa el MISMO proyecto que «La compra»: la casa es la misma lista
-- y se entra con el mismo código de invitación.
-- Pega TODO este archivo en Supabase > SQL Editor > New query y pulsa Run.
-- Se puede ejecutar más de una vez sin duplicar nada.
-- ============================================================

create extension if not exists pgcrypto;

-- La casa de cada persona = su lista de «La compra»
create or replace function public.mi_casa() returns text
language sql stable security definer set search_path = public as $$
  select list_id::text from public.members where user_id = auth.uid() limit 1
$$;
grant execute on function public.mi_casa() to anon, authenticated;

-- ---------- Tablas ----------
create table if not exists public.casa_ajustes (
  list_id text primary key default public.mi_casa(),
  created_at timestamptz not null default now()
);

create table if not exists public.casa_recetas (
  id uuid primary key default gen_random_uuid(),
  list_id text not null default public.mi_casa(),
  nombre text not null,
  momento text not null default 'comida' check (momento in ('comida','cena','ambas')),
  tipo text not null default 'Otros',
  ingredientes text,
  pasos text,
  tiempo int,
  temporada text not null default 'todo' check (temporada in ('todo','invierno','verano')),
  valoracion int check (valoracion between 0 and 5),
  foto text,
  notas text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.casa_menu (
  id uuid primary key default gen_random_uuid(),
  list_id text not null default public.mi_casa(),
  fecha date not null,
  momento text not null check (momento in ('comida','cena')),
  receta_id uuid references public.casa_recetas(id) on delete set null,
  texto text,
  fuera boolean not null default false,
  propuesta boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (list_id, fecha, momento)
);
create index if not exists casa_menu_fecha_idx on public.casa_menu (list_id, fecha);

create table if not exists public.casa_propuestas (
  list_id text not null default public.mi_casa(),
  semana date not null,
  revisada boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (list_id, semana)
);

create table if not exists public.casa_recibos (
  id uuid primary key default gen_random_uuid(),
  list_id text not null default public.mi_casa(),
  nombre text not null,
  categoria text not null default 'Casa',
  importe numeric(10,2),
  frecuencia text not null default 'mensual' check (frecuencia in ('mensual','bimestral','trimestral','semestral','anual')),
  dia int check (dia between 1 and 31),
  mes_inicio int check (mes_inicio between 1 and 12),
  aviso_dias int not null default 3,
  notas text,
  activo boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.casa_pagos (
  id uuid primary key default gen_random_uuid(),
  list_id text not null default public.mi_casa(),
  recibo_id uuid references public.casa_recibos(id) on delete set null,
  nombre text not null,
  categoria text not null default 'Casa',
  importe numeric(10,2) not null default 0,
  fecha date not null default current_date,
  notas text,
  created_at timestamptz not null default now()
);
create index if not exists casa_pagos_fecha_idx on public.casa_pagos (list_id, fecha);

-- ---------- Permisos: cada casa solo ve lo suyo ----------
do $$
declare t text;
begin
  foreach t in array array['casa_ajustes','casa_recetas','casa_menu','casa_propuestas','casa_recibos','casa_pagos'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists casa_todo on public.%I', t);
    execute format('create policy casa_todo on public.%I for all using (list_id = public.mi_casa()) with check (list_id = public.mi_casa())', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    -- Sincronización en tiempo real entre los dos móviles
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- ---------- Fotos de recetas ----------
insert into storage.buckets (id, name, public)
values ('mi-casa', 'mi-casa', true)
on conflict (id) do update set public = true;

drop policy if exists mi_casa_fotos_subir on storage.objects;
create policy mi_casa_fotos_subir on storage.objects for insert to authenticated
  with check (bucket_id = 'mi-casa' and (storage.foldername(name))[1] = public.mi_casa());
drop policy if exists mi_casa_fotos_cambiar on storage.objects;
create policy mi_casa_fotos_cambiar on storage.objects for update to authenticated
  using (bucket_id = 'mi-casa' and (storage.foldername(name))[1] = public.mi_casa());
drop policy if exists mi_casa_fotos_borrar on storage.objects;
create policy mi_casa_fotos_borrar on storage.objects for delete to authenticated
  using (bucket_id = 'mi-casa' and (storage.foldername(name))[1] = public.mi_casa());

select 'Mi casa instalada correctamente' as resultado;
