-- Dos barreras: los grants dicen qué tablas y operaciones; RLS, qué filas.

alter table public.profiles enable row level security;
alter table public.cuentas enable row level security;
alter table public.categorias enable row level security;
alter table public.movimientos enable row level security;
alter table public.presupuestos enable row level security;
alter table public.cotizaciones enable row level security;

-- Se parte de cero, sin depender de los permisos por defecto de cada proyecto.
revoke all on
  public.profiles, public.cuentas, public.categorias, public.movimientos,
  public.presupuestos, public.cotizaciones, public.cuentas_con_saldo
from anon, authenticated, service_role;

grant select, update (nombre) on public.profiles to authenticated;
grant select, insert, update, delete on public.cuentas to authenticated;
grant select, insert, update, delete on public.categorias to authenticated;
grant select, insert, update, delete on public.movimientos to authenticated;
grant select, insert, update, delete on public.presupuestos to authenticated;
grant select on public.cuentas_con_saldo to authenticated;
grant select on public.cotizaciones to authenticated;

-- El service role se saltea RLS: solo recibe lo que usa la sincronización.
grant select, insert on public.cotizaciones to service_role;

create policy "Cada usuario ve su perfil" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "Cada usuario edita su perfil" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Cada usuario maneja sus cuentas" on public.cuentas
  for all to authenticated
  using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));
create policy "Cada usuario maneja sus categorías" on public.categorias
  for all to authenticated
  using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));
create policy "Cada usuario maneja sus movimientos" on public.movimientos
  for all to authenticated
  using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));
create policy "Cada usuario maneja sus presupuestos" on public.presupuestos
  for all to authenticated
  using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));

create policy "Los usuarios leen las cotizaciones" on public.cotizaciones
  for select to authenticated using (true);
