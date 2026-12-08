-- Esquema base. Los montos son numeric (nunca float) y cada fila tiene dueño.

create type public.moneda as enum ('ARS', 'USD');
create type public.tipo_cuenta as enum ('efectivo', 'banco', 'billetera', 'inversion');
create type public.tipo_movimiento as enum ('gasto', 'ingreso', 'transferencia');
create type public.tipo_cotizacion as enum ('mep', 'oficial', 'blue');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null default '',
  creado_en timestamptz not null default now()
);

create table public.cuentas (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  nombre text not null check (btrim(nombre) <> ''),
  tipo public.tipo_cuenta not null,
  moneda public.moneda not null,
  saldo_inicial numeric(18, 2) not null default 0,
  creado_en timestamptz not null default now(),
  -- Permite que un movimiento exija cuenta propia y de la misma moneda.
  unique (id, usuario_id, moneda)
);
create index on public.cuentas (usuario_id);

create table public.categorias (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  nombre text not null check (btrim(nombre) <> ''),
  creado_en timestamptz not null default now(),
  unique (usuario_id, nombre),
  unique (id, usuario_id)
);

create table public.movimientos (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  tipo public.tipo_movimiento not null,
  -- Siempre positivo: el signo lo da el tipo.
  monto numeric(18, 2) not null check (monto > 0),
  moneda public.moneda not null,
  cuenta_id uuid not null,
  -- Solo en transferencias: a dónde fue y cuánto llegó (puede ser otra moneda).
  cuenta_destino_id uuid,
  monto_destino numeric(18, 2) check (monto_destino > 0),
  moneda_destino public.moneda,
  categoria_id uuid,
  -- Fecha calendario de Argentina.
  fecha date not null,
  nota text not null default '',
  -- Pesos por dólar MEP al registrarlo. Null si no había cotización.
  cotizacion_mep numeric(18, 4) check (cotizacion_mep > 0),
  creado_en timestamptz not null default now(),
  foreign key (cuenta_id, usuario_id, moneda)
    references public.cuentas (id, usuario_id, moneda),
  foreign key (cuenta_destino_id, usuario_id, moneda_destino)
    references public.cuentas (id, usuario_id, moneda),
  foreign key (categoria_id, usuario_id)
    references public.categorias (id, usuario_id) on delete set null (categoria_id),
  constraint transferencia_completa check (
    case when tipo = 'transferencia' then
      num_nulls(cuenta_destino_id, monto_destino, moneda_destino) = 0
      and cuenta_destino_id <> cuenta_id
      and categoria_id is null
      and (moneda <> moneda_destino or monto = monto_destino)
    else
      num_nonnulls(cuenta_destino_id, monto_destino, moneda_destino) = 0
    end
  )
);
create index on public.movimientos (usuario_id, fecha desc);
create index on public.movimientos (cuenta_id);
create index on public.movimientos (cuenta_destino_id);
create index on public.movimientos (categoria_id);

create table public.presupuestos (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  categoria_id uuid not null,
  -- Primer día del mes.
  mes date not null check (extract(day from mes) = 1),
  monto_usd numeric(18, 2) not null check (monto_usd > 0),
  creado_en timestamptz not null default now(),
  unique (usuario_id, categoria_id, mes),
  foreign key (categoria_id, usuario_id)
    references public.categorias (id, usuario_id) on delete cascade
);
create index on public.presupuestos (categoria_id);

create table public.cotizaciones (
  id bigint generated always as identity primary key,
  tipo public.tipo_cotizacion not null,
  -- Pesos por dólar.
  compra numeric(18, 4) not null check (compra > 0),
  venta numeric(18, 4) not null check (venta > 0),
  fuente text not null,
  fecha_hora timestamptz not null,
  creado_en timestamptz not null default now(),
  -- Hace idempotente la sincronización.
  unique (tipo, fuente, fecha_hora)
);
create index on public.cotizaciones (tipo, fecha_hora desc);

-- Saldo actual de cada cuenta. security_invoker: respeta el RLS de quien consulta.
create view public.cuentas_con_saldo with (security_invoker = true) as
select
  c.id,
  c.usuario_id,
  c.nombre,
  c.tipo,
  c.moneda,
  c.saldo_inicial
    + coalesce((
        select sum(case when m.tipo = 'ingreso' then m.monto else -m.monto end)
        from public.movimientos m where m.cuenta_id = c.id
      ), 0)
    + coalesce((
        select sum(m.monto_destino)
        from public.movimientos m where m.cuenta_destino_id = c.id
      ), 0) as saldo
from public.cuentas c;

-- Al crear un usuario: su perfil y las categorías por defecto.
create schema private;

create function private.preparar_usuario_nuevo() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  insert into public.categorias (usuario_id, nombre)
  select new.id, unnest(array[
    'Supermercado', 'Delivery', 'Salidas', 'Auto', 'Servicios',
    'Suscripciones', 'Salud', 'Sueldo', 'Otros'
  ]);
  return new;
end;
$$;
revoke all on function private.preparar_usuario_nuevo() from public;

create trigger preparar_usuario_nuevo
after insert on auth.users
for each row execute function private.preparar_usuario_nuevo();
