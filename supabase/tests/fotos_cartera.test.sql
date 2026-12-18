begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'ana@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'beto@example.test');

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-00000000000a", "role": "authenticated"}';
select public.guardar_credenciales_broker('ppi', '{"apiKey":"a","apiSecret":"b"}');
select throws_ok($$ select private.guardar_foto_cartera('00000000-0000-0000-0000-00000000000a', 'ppi') $$, '42501', null, 'un usuario no saca fotos a mano');

set local role service_role;
select public.guardar_sync_broker('00000000-0000-0000-0000-00000000000a', 'ppi', '{
  "saldos": [{"moneda": "ARS", "plazo_dias": 0, "monto": "1000"}],
  "posiciones": [
    {"ticker": "GGAL", "descripcion": "Galicia", "clase": "ACCIONES", "cantidad": "1", "moneda": "ARS", "precio": "500", "valuacion": "500"},
    {"ticker": "AL30", "descripcion": "Bono", "clase": "BONOS", "cantidad": "10", "moneda": "USD", "precio": "1", "valuacion": "10"}
  ]
}');
-- Otra sincronización el mismo día pisa la foto, no la suma.
select public.guardar_sync_broker('00000000-0000-0000-0000-00000000000a', 'ppi', '{
  "saldos": [{"moneda": "ARS", "plazo_dias": 0, "monto": "2000"}],
  "posiciones": [{"ticker": "AL30", "descripcion": "Bono", "clase": "BONOS", "cantidad": "10", "moneda": "USD", "precio": "1", "valuacion": "10"}]
}');

set local role authenticated;
select results_eq(
  'select moneda::text, monto from public.fotos_cartera order by moneda',
  $$ values ('ARS', 2000::numeric), ('USD', 10::numeric) $$,
  'la foto del día suma posiciones y saldos por moneda, y la última pisa a la anterior'
);
select is(
  (select fecha from public.fotos_cartera limit 1),
  (now() at time zone 'America/Argentina/Buenos_Aires')::date,
  'la fecha es la de Argentina'
);

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-00000000000b", "role": "authenticated"}';
select is_empty('select * from public.fotos_cartera', 'cada uno ve solo sus fotos');

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-00000000000a", "role": "authenticated"}';
select public.desconectar_broker('ppi');
select is_empty('select * from public.posiciones_broker', 'al desconectar se van las posiciones');
select isnt_empty('select * from public.fotos_cartera', 'y las fotos quedan como historia');

select * from finish();
rollback;
