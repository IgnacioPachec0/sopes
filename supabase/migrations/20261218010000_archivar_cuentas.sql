-- Archivar una cuenta: deja de aparecer para cargar, pero sus movimientos y
-- su historia quedan. Null es activa; si no, desde cuándo está archivada.
alter table public.cuentas add column archivada_en timestamptz;

-- La vista suma la columna al final: así se puede reemplazar sin recrearla.
create or replace view public.cuentas_con_saldo with (security_invoker = true) as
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
      ), 0) as saldo,
  c.archivada_en
from public.cuentas c;
