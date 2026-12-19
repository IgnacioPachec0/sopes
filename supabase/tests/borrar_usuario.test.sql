-- Borrar un usuario de Auth se lleva todos sus datos y sus claves de Vault,
-- y no toca nada de otro usuario.
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'ana@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'beto@example.test');

-- Filas de un usuario en todas las tablas públicas con usuario_id. Mira el
-- catálogo, así una tabla nueva queda cubierta sin tocar este test.
create function pg_temp.filas_de(p_usuario uuid) returns bigint
language plpgsql as $$
declare
  v_tabla text;
  v_cuenta bigint;
  v_total bigint := 0;
begin
  for v_tabla in
    select c.table_name from information_schema.columns c
    join information_schema.tables t using (table_schema, table_name)
    where c.table_schema = 'public' and c.column_name = 'usuario_id'
      and t.table_type = 'BASE TABLE'
  loop
    execute format('select count(*) from public.%I where usuario_id = $1', v_tabla)
      into v_cuenta using p_usuario;
    v_total := v_total + v_cuenta;
  end loop;
  return v_total + (select count(*) from public.profiles where id = p_usuario);
end;
$$;

create function pg_temp.secretos_broker() returns bigint
language sql as $$
  select count(*) from vault.secrets where name like 'broker:%';
$$;

-- Cada uno carga de todo: cuentas, movimientos (con una transferencia),
-- presupuesto, atajo, PPI conectado y una cartera sincronizada.
create function pg_temp.cargar_de_todo(p_usuario uuid) returns void
language plpgsql as $$
declare
  v_pesos uuid;
  v_dolares uuid;
  v_categoria uuid;
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', p_usuario, 'role', 'authenticated')::text, true);
  insert into public.cuentas (usuario_id, nombre, tipo, moneda)
    values (p_usuario, 'Caja', 'efectivo', 'ARS') returning id into v_pesos;
  insert into public.cuentas (usuario_id, nombre, tipo, moneda)
    values (p_usuario, 'Dólares', 'banco', 'USD') returning id into v_dolares;
  select id into v_categoria from public.categorias where usuario_id = p_usuario limit 1;
  insert into public.movimientos (usuario_id, tipo, monto, moneda, cuenta_id, categoria_id, fecha)
    values (p_usuario, 'gasto', 100, 'ARS', v_pesos, v_categoria, '2026-12-18');
  insert into public.movimientos
    (usuario_id, tipo, monto, moneda, cuenta_id, cuenta_destino_id, monto_destino, moneda_destino, fecha)
    values (p_usuario, 'transferencia', 1500, 'ARS', v_pesos, v_dolares, 1, 'USD', '2026-12-18');
  insert into public.presupuestos (usuario_id, categoria_id, mes, monto_usd)
    values (p_usuario, v_categoria, '2026-12-01', 50);
  insert into public.plantillas (usuario_id, nombre, tipo, categoria_id, cuenta_id, moneda)
    values (p_usuario, 'Café', 'gasto', v_categoria, v_pesos, 'ARS');
  perform public.guardar_credenciales_broker('ppi', '{"clave":"x"}');
  perform public.guardar_sync_broker(p_usuario, 'ppi', '{
    "saldos": [{"moneda": "ARS", "plazo_dias": 0, "monto": 10}],
    "posiciones": [{"ticker": "AL30", "descripcion": "Bono", "clase": "BONOS",
      "cantidad": 1, "moneda": "USD", "precio": 1, "valuacion": 1}],
    "movimientos": [{"id_externo": "m1", "fecha": "2026-12-18", "tipo": "compra",
      "descripcion": "Compra", "monto": 1, "moneda": "USD"}]
  }');
end;
$$;

select pg_temp.cargar_de_todo('00000000-0000-0000-0000-00000000000a');
select pg_temp.cargar_de_todo('00000000-0000-0000-0000-00000000000b');
select cmp_ok(pg_temp.filas_de('00000000-0000-0000-0000-00000000000a'), '>', 15::bigint, 'Ana tiene datos en todas las tablas');
select is(pg_temp.secretos_broker(), 2::bigint, 'cada uno tiene su clave de PPI en Vault');

-- Lo que hace la API de admin de Auth al borrar un usuario.
select lives_ok($$ delete from auth.users where id = '00000000-0000-0000-0000-00000000000a' $$, 'se borra el usuario de Ana');
select is(pg_temp.filas_de('00000000-0000-0000-0000-00000000000a'), 0::bigint, 'no queda ninguna fila de Ana');
select is(pg_temp.secretos_broker(), 1::bigint, 'su clave de Vault se fue, y la de Beto sigue');

select * from finish();
rollback;
