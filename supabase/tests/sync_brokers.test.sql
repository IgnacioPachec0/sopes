begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'ana@example.test');

set local role anon;
select throws_ok('select * from public.posiciones_broker', '42501', null, 'anon no lee posiciones');
select throws_ok('select * from public.sync_runs', '42501', null, 'anon no lee sync_runs');

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-00000000000a", "role": "authenticated"}';
select throws_ok('select * from public.credenciales_para_sincronizar()', '42501', null, 'un usuario no lee las claves de todos');
select throws_ok($$ select public.guardar_sync_broker('00000000-0000-0000-0000-00000000000a', 'ppi', '{}') $$, '42501', null, 'un usuario no escribe su cartera');
select throws_ok($$ select public.registrar_fallo_sync_broker('00000000-0000-0000-0000-00000000000a', 'ppi', true, 'x') $$, '42501', null, 'un usuario no registra corridas');
select throws_ok($$ insert into public.movimientos_broker (usuario_id, broker, id_externo, fecha, tipo, descripcion, monto, moneda) values ('00000000-0000-0000-0000-00000000000a', 'ppi', 'x', '2026-12-01', 'otro', 'x', 1, 'ARS') $$, '42501', null, 'un usuario no inventa movimientos de broker');
select throws_ok('select private.invocar_sync_brokers()', '42501', null, 'un usuario no dispara la sincronización');

set local role service_role;
select throws_ok('select * from public.posiciones_broker', '42501', null, 'el service role solo escribe por las funciones');
select lives_ok('select * from public.credenciales_para_sincronizar()', 'el service role lee las claves para sincronizar');

select * from finish();
rollback;
