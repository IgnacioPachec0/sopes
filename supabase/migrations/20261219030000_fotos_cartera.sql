-- Foto diaria de cada cartera de broker: cuánto había en cada moneda (posiciones
-- más plata sin invertir). El broker no da historia, así que la armamos nosotros:
-- cada sincronización pisa la foto del día, y la última del día queda como cierre.
-- Se guarda en la moneda original; la conversión a USD se hace al leer, al MEP
-- de hoy, igual que el resto del gráfico de patrimonio.
create table public.fotos_cartera (
  usuario_id uuid not null references public.profiles (id) on delete cascade,
  broker text not null,
  fecha date not null,
  moneda public.moneda not null,
  monto numeric(24, 8) not null,
  primary key (usuario_id, broker, fecha, moneda)
);

alter table public.fotos_cartera enable row level security;
create policy "cada uno lee sus fotos" on public.fotos_cartera
  for select to authenticated using (usuario_id = (select auth.uid()));
grant select on public.fotos_cartera to authenticated;

-- Saca la foto de hoy (en hora argentina) de lo que hay ahora en la cartera.
create function private.guardar_foto_cartera(p_usuario uuid, p_broker text)
returns void
language sql security definer set search_path = '' as $$
  delete from public.fotos_cartera
  where usuario_id = p_usuario and broker = p_broker
    and fecha = (now() at time zone 'America/Argentina/Buenos_Aires')::date;

  insert into public.fotos_cartera (usuario_id, broker, fecha, moneda, monto)
  select p_usuario, p_broker,
    (now() at time zone 'America/Argentina/Buenos_Aires')::date, moneda, sum(monto)
  from (
    select moneda, valuacion as monto from public.posiciones_broker
    where usuario_id = p_usuario and broker = p_broker
    union all
    select moneda, monto from public.saldos_broker
    where usuario_id = p_usuario and broker = p_broker
  ) cartera
  group by moneda;
$$;
revoke all on function private.guardar_foto_cartera(uuid, text) from public, anon, authenticated;

-- Al desconectar un broker se van sus posiciones y saldos, que ya no se van a
-- actualizar y no tienen que seguir sumando. Las fotos quedan: son historia.
create function private.borrar_cartera_broker()
returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.posiciones_broker
  where usuario_id = old.usuario_id and broker = old.broker;
  delete from public.saldos_broker
  where usuario_id = old.usuario_id and broker = old.broker;
  return old;
end;
$$;
create trigger borrar_cartera_broker
  after delete on public.credenciales_broker
  for each row execute function private.borrar_cartera_broker();

-- La misma función de sincronización, ahora sacando la foto del día.
create or replace function public.guardar_sync_broker(p_usuario uuid, p_broker text, p_datos jsonb)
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
    (usuario_id, broker, ticker, descripcion, clase, cantidad, moneda, precio, valuacion)
  select p_usuario, p_broker, p.ticker, min(p.descripcion), min(coalesce(p.clase, '')),
    sum(p.cantidad), p.moneda, max(p.precio), sum(p.valuacion)
  from jsonb_to_recordset(coalesce(p_datos -> 'posiciones', '[]'))
    as p (ticker text, descripcion text, clase text, cantidad numeric,
          moneda public.moneda, precio numeric, valuacion numeric)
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

  perform private.guardar_foto_cartera(p_usuario, p_broker);

  insert into public.sync_runs (usuario_id, broker, resultado, movimientos)
  values (p_usuario, p_broker, 'ok', v_nuevos);
end;
$$;


-- Arranca con la foto de hoy para quien ya tiene una cartera sincronizada.
select private.guardar_foto_cartera(usuario_id, broker)
from (
  select usuario_id, broker from public.posiciones_broker
  union
  select usuario_id, broker from public.saldos_broker
) conectados;
