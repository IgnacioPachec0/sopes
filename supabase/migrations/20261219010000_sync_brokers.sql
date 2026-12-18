-- Lo que trae sync-brokers de cada broker, y el registro de cada corrida.
-- El worker escribe solo con las funciones de abajo (service role); cada
-- usuario lee lo suyo.

create table public.saldos_broker (
  usuario_id uuid not null references public.profiles (id) on delete cascade,
  broker text not null,
  moneda public.moneda not null,
  -- Días hábiles hasta que se liquida (0 = disponible ya).
  plazo_dias smallint not null check (plazo_dias >= 0),
  monto numeric(20, 4) not null,
  actualizado_en timestamptz not null default now(),
  primary key (usuario_id, broker, moneda, plazo_dias)
);

create table public.posiciones_broker (
  usuario_id uuid not null references public.profiles (id) on delete cascade,
  broker text not null,
  ticker text not null check (btrim(ticker) <> ''),
  descripcion text not null,
  cantidad numeric(24, 8) not null,
  moneda public.moneda not null,
  precio numeric(24, 8) not null,
  valuacion numeric(20, 4) not null,
  actualizada_en timestamptz not null default now(),
  primary key (usuario_id, broker, ticker, moneda)
);

create table public.movimientos_broker (
  usuario_id uuid not null references public.profiles (id) on delete cascade,
  broker text not null,
  -- El id que da el adaptador: estable, así repetir la sincronización no duplica.
  id_externo text not null,
  fecha date not null,
  tipo text not null check (
    tipo in ('compra', 'venta', 'deposito', 'extraccion', 'renta', 'comision', 'otro')
  ),
  descripcion text not null,
  ticker text,
  cantidad numeric(24, 8),
  monto numeric(20, 4) not null,
  moneda public.moneda not null,
  creado_en timestamptz not null default now(),
  primary key (usuario_id, broker, id_externo)
);
create index on public.movimientos_broker (usuario_id, fecha desc);

create table public.sync_runs (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references public.profiles (id) on delete cascade,
  broker text not null,
  terminada_en timestamptz not null default now(),
  -- 'ok', 'rechazada' (el broker no acepta las claves) o 'error'.
  resultado text not null check (resultado in ('ok', 'rechazada', 'error')),
  -- Un código corto, nunca el mensaje del broker: podría traer datos.
  error text,
  movimientos integer not null default 0
);
create index on public.sync_runs (usuario_id, broker, terminada_en desc);

alter table public.saldos_broker enable row level security;
alter table public.posiciones_broker enable row level security;
alter table public.movimientos_broker enable row level security;
alter table public.sync_runs enable row level security;

revoke all on
  public.saldos_broker, public.posiciones_broker, public.movimientos_broker, public.sync_runs
from anon, authenticated, service_role;

grant select on
  public.saldos_broker, public.posiciones_broker, public.movimientos_broker, public.sync_runs
to authenticated;

create policy "Cada usuario ve sus saldos de broker" on public.saldos_broker
  for select to authenticated using (usuario_id = (select auth.uid()));
create policy "Cada usuario ve sus posiciones" on public.posiciones_broker
  for select to authenticated using (usuario_id = (select auth.uid()));
create policy "Cada usuario ve sus movimientos de broker" on public.movimientos_broker
  for select to authenticated using (usuario_id = (select auth.uid()));
create policy "Cada usuario ve sus sincronizaciones" on public.sync_runs
  for select to authenticated using (usuario_id = (select auth.uid()));

-- Las claves de cada conexión activa, descifradas. Solo para el worker.
create function public.credenciales_para_sincronizar()
returns table (usuario_id uuid, broker text, credenciales text)
language sql security definer set search_path = '' as $$
  select c.usuario_id, c.broker, s.decrypted_secret
  from public.credenciales_broker c
  join vault.decrypted_secrets s on s.id = c.secreto_id
  where c.estado = 'activa';
$$;

-- Guarda una sincronización exitosa, todo o nada: saldos y posiciones se
-- reemplazan por la foto nueva y los movimientos se suman sin duplicar.
-- p_datos: { saldos: [...], posiciones: [...], movimientos: [...] } con los
-- montos como texto, para no perder precisión en JSON.
create function public.guardar_sync_broker(p_usuario uuid, p_broker text, p_datos jsonb)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_nuevos integer;
begin
  delete from public.saldos_broker where usuario_id = p_usuario and broker = p_broker;
  insert into public.saldos_broker (usuario_id, broker, moneda, plazo_dias, monto)
  select p_usuario, p_broker, s.moneda, s.plazo_dias, sum(s.monto)
  from jsonb_to_recordset(coalesce(p_datos -> 'saldos', '[]'))
    as s (moneda public.moneda, plazo_dias smallint, monto numeric)
  group by s.moneda, s.plazo_dias;

  delete from public.posiciones_broker where usuario_id = p_usuario and broker = p_broker;
  insert into public.posiciones_broker
    (usuario_id, broker, ticker, descripcion, cantidad, moneda, precio, valuacion)
  select p_usuario, p_broker, p.ticker, min(p.descripcion), sum(p.cantidad),
    p.moneda, max(p.precio), sum(p.valuacion)
  from jsonb_to_recordset(coalesce(p_datos -> 'posiciones', '[]'))
    as p (ticker text, descripcion text, cantidad numeric, moneda public.moneda,
          precio numeric, valuacion numeric)
  group by p.ticker, p.moneda;

  insert into public.movimientos_broker
    (usuario_id, broker, id_externo, fecha, tipo, descripcion, ticker, cantidad, monto, moneda)
  select p_usuario, p_broker, m.id_externo, m.fecha, m.tipo, m.descripcion,
    m.ticker, m.cantidad, m.monto, m.moneda
  from jsonb_to_recordset(coalesce(p_datos -> 'movimientos', '[]'))
    as m (id_externo text, fecha date, tipo text, descripcion text, ticker text,
          cantidad numeric, monto numeric, moneda public.moneda)
  on conflict (usuario_id, broker, id_externo) do nothing;
  get diagnostics v_nuevos = row_count;

  insert into public.sync_runs (usuario_id, broker, resultado, movimientos)
  values (p_usuario, p_broker, 'ok', v_nuevos);
end;
$$;

-- Registra una corrida fallida. Si el broker rechazó las claves, la conexión
-- queda 'rechazada' y no se vuelve a intentar hasta que el usuario las cargue.
create function public.registrar_fallo_sync_broker(
  p_usuario uuid, p_broker text, p_rechazada boolean, p_error text
)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.sync_runs (usuario_id, broker, resultado, error)
  values (p_usuario, p_broker, case when p_rechazada then 'rechazada' else 'error' end,
    left(p_error, 200));
  if p_rechazada then
    update public.credenciales_broker set estado = 'rechazada'
    where usuario_id = p_usuario and broker = p_broker;
  end if;
end;
$$;

revoke all on function public.credenciales_para_sincronizar() from public, anon, authenticated;
revoke all on function public.guardar_sync_broker(uuid, text, jsonb) from public, anon, authenticated;
revoke all on function public.registrar_fallo_sync_broker(uuid, text, boolean, text) from public, anon, authenticated;
grant execute on function public.credenciales_para_sincronizar() to service_role;
grant execute on function public.guardar_sync_broker(uuid, text, jsonb) to service_role;
grant execute on function public.registrar_fallo_sync_broker(uuid, text, boolean, text) to service_role;

-- pg_cron llama a la Edge Function. URL y clave salen de Vault
-- (sync_brokers_url y cron_secret), nunca de este archivo.
create function private.invocar_sync_brokers() returns void
language plpgsql security definer set search_path = '' as $$
declare
  destino text;
  clave text;
begin
  select decrypted_secret into destino
    from vault.decrypted_secrets where name = 'sync_brokers_url';
  select decrypted_secret into clave
    from vault.decrypted_secrets where name = 'cron_secret';

  if destino is null or clave is null then
    raise log 'sync-brokers: faltan secretos en Vault, no se ejecuta';
    return;
  end if;

  perform net.http_post(
    url := destino,
    headers := jsonb_build_object('x-cron-secret', clave),
    timeout_milliseconds := 60000
  );
end;
$$;
revoke all on function private.invocar_sync_brokers() from public;

-- pg_cron usa UTC; Argentina es UTC-3 todo el año. Mercado: 11 a 17 h de lunes
-- a viernes → cada 15 minutos de 14:00 a 19:45 UTC, más el cierre (17:30 h).
select cron.schedule(
  'sync-brokers', '*/15 14-19 * * 1-5',
  'select private.invocar_sync_brokers()'
);
select cron.schedule(
  'sync-brokers-cierre', '30 20 * * 1-5',
  'select private.invocar_sync_brokers()'
);
