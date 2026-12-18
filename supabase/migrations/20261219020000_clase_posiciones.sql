-- El tipo de activo de cada posición, como lo agrupa el broker ("ACCIONES",
-- "CEDEARS"…), para la dona de Inversiones. Vacío hasta la próxima sincronización.
alter table public.posiciones_broker add column clase text not null default '';

-- La misma función, ahora guardando la clase. "or replace" conserva los permisos.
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

  insert into public.sync_runs (usuario_id, broker, resultado, movimientos)
  values (p_usuario, p_broker, 'ok', v_nuevos);
end;
$$;

