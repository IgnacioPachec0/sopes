begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'ana@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'beto@example.test');

-- Cuántos secretos de brokers hay en Vault (se mira como dueño de la base).
create function pg_temp.secretos_broker() returns bigint
language sql security definer set search_path = '' as $$
  select count(*) from vault.secrets where name like 'broker:%';
$$;
grant execute on function pg_temp.secretos_broker() to anon, authenticated;

-- Sin sesión no se ve ni se guarda nada.
set local role anon;
select throws_ok('select * from public.credenciales_broker', '42501', null, 'anon no lee credenciales_broker');
select throws_ok($$ select public.guardar_credenciales_broker('ppi', 'x') $$, '42501', null, 'anon no guarda credenciales');

-- Beto conecta PPI.
set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-00000000000b", "role": "authenticated"}';
select lives_ok($$ select public.guardar_credenciales_broker('ppi', '{"clave":"de-beto"}') $$, 'Beto conecta PPI');

-- Ana.
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-00000000000a", "role": "authenticated"}';
select is((select count(*) from public.credenciales_broker), 0::bigint, 'Ana no ve el broker de Beto');
select lives_ok($$ select public.guardar_credenciales_broker('ppi', '{"clave":"vieja"}') $$, 'Ana conecta PPI');
select lives_ok($$ select public.guardar_credenciales_broker('ppi', '{"clave":"nueva"}') $$, 'Ana reemplaza sus claves');
select results_eq('select broker, estado from public.credenciales_broker', $$ values ('ppi', 'activa') $$, 'Ana ve solo su conexión, una sola vez');
select is(pg_temp.secretos_broker(), 2::bigint, 'reemplazar no deja secretos de más en Vault');

select throws_ok('select secreto_id from public.credenciales_broker', '42501', null, 'Ana no ve la referencia al secreto');
select throws_ok('select * from vault.decrypted_secrets', '42501', null, 'Ana no lee Vault');
select throws_ok($$ insert into public.credenciales_broker (broker, secreto_id) values ('otro', gen_random_uuid()) $$, '42501', null, 'Ana no escribe la tabla directo');
select throws_ok($$ select public.guardar_credenciales_broker('ppi', '  ') $$, '22023', null, 'las credenciales no pueden estar vacías');

select lives_ok($$ select public.desconectar_broker('ppi') $$, 'Ana desconecta PPI');
select is(pg_temp.secretos_broker(), 1::bigint, 'desconectar borra su secreto de Vault, y solo el suyo');

select * from finish();
rollback;
