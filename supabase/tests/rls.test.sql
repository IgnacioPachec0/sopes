begin;
create extension if not exists pgtap with schema extensions;
select plan(42);

-- Dos usuarios, cada uno con una cuenta.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'ana@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'beto@example.test');
insert into public.cuentas (id, usuario_id, nombre, tipo, moneda, saldo_inicial) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000000a', 'Pesos de Ana', 'banco', 'ARS', 1000),
  ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-00000000000a', 'Dólares de Ana', 'banco', 'USD', 10),
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-00000000000b', 'Pesos de Beto', 'banco', 'ARS', 5000);
insert into public.movimientos (id, usuario_id, tipo, monto, moneda, cuenta_id, fecha) values
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-00000000000b', 'gasto', 50, 'ARS', '00000000-0000-0000-0000-0000000000b1', '2026-12-08');
insert into public.presupuestos (usuario_id, categoria_id, mes, monto_usd)
  select usuario_id, id, '2026-12-01', 100 from public.categorias
  where usuario_id = '00000000-0000-0000-0000-00000000000b' and nombre = 'Auto';
insert into public.plantillas (usuario_id, nombre, tipo, cuenta_id, moneda, categoria_id)
  select usuario_id, 'Nafta', 'gasto', '00000000-0000-0000-0000-0000000000b1', 'ARS', id from public.categorias
  where usuario_id = '00000000-0000-0000-0000-00000000000b' and nombre = 'Auto';
insert into public.cotizaciones (tipo, compra, venta, fuente, fecha_hora)
  values ('mep', 1500, 1510, 'prueba', '2026-12-08T12:00:00Z');

-- RLS activo en todas las tablas, también en las que se agreguen.
select is_empty(
  $$ select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity $$,
  'todas las tablas de public tienen RLS');

select is(
  (select count(*) from public.categorias where usuario_id = '00000000-0000-0000-0000-00000000000a'),
  9::bigint, 'un usuario nuevo recibe las categorías por defecto');

-- Sin sesión no se accede a nada.
set local role anon;
select throws_ok('select * from public.profiles', '42501', null, 'anon no lee profiles');
select throws_ok('select * from public.cuentas', '42501', null, 'anon no lee cuentas');
select throws_ok('select * from public.categorias', '42501', null, 'anon no lee categorias');
select throws_ok('select * from public.movimientos', '42501', null, 'anon no lee movimientos');
select throws_ok('select * from public.presupuestos', '42501', null, 'anon no lee presupuestos');
select throws_ok('select * from public.plantillas', '42501', null, 'anon no lee plantillas');
select throws_ok('select * from public.cotizaciones', '42501', null, 'anon no lee cotizaciones');
select throws_ok('select * from public.cuentas_con_saldo', '42501', null, 'anon no lee saldos');

-- Ana.
set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-00000000000a", "role": "authenticated"}';

select is((select count(*) from public.profiles), 1::bigint, 'Ana ve solo su perfil');
select is((select count(*) from public.cuentas), 2::bigint, 'Ana ve solo sus cuentas');
select is((select count(*) from public.categorias), 9::bigint, 'Ana ve solo sus categorías');
select is((select count(*) from public.movimientos), 0::bigint, 'Ana no ve movimientos de Beto');
select is((select count(*) from public.presupuestos), 0::bigint, 'Ana no ve presupuestos de Beto');
select is((select count(*) from public.plantillas), 0::bigint, 'Ana no ve plantillas de Beto');
select is((select count(*) from public.cuentas_con_saldo), 2::bigint, 'la vista de saldos respeta RLS');

select is_empty($$ update public.cuentas set nombre = 'x' where id = '00000000-0000-0000-0000-0000000000b1' returning 1 $$, 'Ana no edita cuentas de Beto');
select is_empty($$ update public.cuentas set archivada_en = now() where id = '00000000-0000-0000-0000-0000000000b1' returning 1 $$, 'Ana no archiva cuentas de Beto');
select isnt_empty($$ update public.cuentas set archivada_en = now() where id = '00000000-0000-0000-0000-0000000000a2' returning 1 $$, 'Ana archiva una cuenta suya');
select is_empty($$ delete from public.movimientos where id = '00000000-0000-0000-0000-0000000000b2' returning 1 $$, 'Ana no borra movimientos de Beto');
select is_empty($$ update public.profiles set nombre = 'x' where id = '00000000-0000-0000-0000-00000000000b' returning id $$, 'Ana no edita el perfil de Beto');
select throws_ok($$ insert into public.cuentas (usuario_id, nombre, tipo, moneda) values ('00000000-0000-0000-0000-00000000000b', 'x', 'banco', 'ARS') $$, '42501', null, 'Ana no crea cuentas a nombre de Beto');
select throws_ok($$ insert into public.categorias (usuario_id, nombre) values ('00000000-0000-0000-0000-00000000000b', 'x') $$, '42501', null, 'Ana no crea categorías a nombre de Beto');
select throws_ok($$ update public.cuentas set usuario_id = '00000000-0000-0000-0000-00000000000b' $$, '42501', null, 'Ana no pasa sus cuentas a Beto');
select throws_ok($$ insert into public.presupuestos (categoria_id, mes, monto_usd) select gen_random_uuid(), '2026-12-01', 1 $$, '23503', null, 'un presupuesto exige una categoría propia');
select throws_ok($$ insert into public.movimientos (tipo, monto, moneda, cuenta_id, fecha) values ('gasto', 1, 'ARS', '00000000-0000-0000-0000-0000000000b1', '2026-12-08') $$, '23503', null, 'Ana no gasta de una cuenta de Beto');
select throws_ok($$ insert into public.plantillas (nombre, tipo, cuenta_id, moneda, categoria_id) select 'x', 'gasto', '00000000-0000-0000-0000-0000000000b1', 'ARS', id from public.categorias limit 1 $$, '23503', null, 'una plantilla exige una cuenta propia');
select throws_ok($$ insert into public.plantillas (nombre, tipo, cuenta_id, moneda, categoria_id) select 'x', 'gasto', '00000000-0000-0000-0000-0000000000a1', 'USD', id from public.categorias limit 1 $$, '23503', null, 'una plantilla va en la moneda de su cuenta');
select throws_ok($$ insert into public.plantillas (nombre, tipo, cuenta_id, moneda, categoria_id) select 'x', 'transferencia', '00000000-0000-0000-0000-0000000000a1', 'ARS', id from public.categorias limit 1 $$, '23514', null, 'una plantilla no es una transferencia');
select throws_ok($$ insert into public.movimientos (tipo, monto, moneda, cuenta_id, cuenta_destino_id, monto_destino, moneda_destino, fecha) values ('transferencia', 1, 'ARS', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b1', 1, 'ARS', '2026-12-08') $$, '23503', null, 'Ana no transfiere a una cuenta de Beto');

select lives_ok($$ insert into public.movimientos (tipo, monto, moneda, cuenta_id, fecha) values ('gasto', 100.10, 'ARS', '00000000-0000-0000-0000-0000000000a1', '2026-12-08'), ('ingreso', 50.05, 'ARS', '00000000-0000-0000-0000-0000000000a1', '2026-12-08') $$, 'Ana registra movimientos en su cuenta');
select lives_ok($$ insert into public.movimientos (tipo, monto, moneda, cuenta_id, cuenta_destino_id, monto_destino, moneda_destino, fecha) values ('transferencia', 300, 'ARS', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a2', 0.2, 'USD', '2026-12-08') $$, 'Ana transfiere entre sus cuentas');
select is((select saldo from public.cuentas_con_saldo where moneda = 'ARS'), 649.95, 'el saldo en pesos suma y resta bien');
select is((select saldo from public.cuentas_con_saldo where moneda = 'USD'), 10.20, 'el saldo en dólares recibe la transferencia');
select throws_ok($$ insert into public.movimientos (tipo, monto, moneda, cuenta_id, fecha) values ('gasto', 1, 'USD', '00000000-0000-0000-0000-0000000000a1', '2026-12-08') $$, '23503', null, 'la moneda tiene que ser la de la cuenta');
select throws_ok($$ insert into public.movimientos (tipo, monto, moneda, cuenta_id, fecha) values ('transferencia', 1, 'ARS', '00000000-0000-0000-0000-0000000000a1', '2026-12-08') $$, '23514', null, 'una transferencia exige destino');

select is((select count(*) from public.cotizaciones where fuente = 'prueba'), 1::bigint, 'un usuario lee cotizaciones');
select throws_ok($$ insert into public.cotizaciones (tipo, compra, venta, fuente, fecha_hora) values ('mep', 1, 1, 'x', now()) $$, '42501', null, 'un usuario no escribe cotizaciones');
select throws_ok('select private.invocar_sync_cotizaciones()', '42501', null, 'un usuario no dispara la sincronización');

-- Service role.
set local role service_role;
select lives_ok($$ insert into public.cotizaciones (tipo, compra, venta, fuente, fecha_hora) values ('mep', 1, 1, 'prueba', now()) $$, 'el service role escribe cotizaciones');
select throws_ok('select * from public.movimientos', '42501', null, 'el service role no lee movimientos');

select * from finish();
rollback;
