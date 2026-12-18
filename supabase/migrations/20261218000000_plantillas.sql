-- Plantillas: atajos de un toque para los gastos e ingresos que se repiten
-- (el café, la nafta, el alquiler). Guardan qué se carga, no cuándo.

create table public.plantillas (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  nombre text not null check (btrim(nombre) <> '' and char_length(nombre) <= 40),
  tipo public.tipo_movimiento not null check (tipo <> 'transferencia'),
  cuenta_id uuid not null,
  -- La de la cuenta: la FK de abajo no deja que difieran.
  moneda public.moneda not null,
  categoria_id uuid not null,
  -- Null: el atajo completa todo menos el monto, que se escribe cada vez.
  monto_sugerido numeric(18, 2) check (monto_sugerido > 0),
  creado_en timestamptz not null default now(),
  unique (usuario_id, nombre),
  -- Sin la cuenta o la categoría, el atajo ya no sirve: se va con ellas.
  foreign key (cuenta_id, usuario_id, moneda)
    references public.cuentas (id, usuario_id, moneda) on delete cascade,
  foreign key (categoria_id, usuario_id)
    references public.categorias (id, usuario_id) on delete cascade
);
create index on public.plantillas (cuenta_id);
create index on public.plantillas (categoria_id);

alter table public.plantillas enable row level security;
revoke all on public.plantillas from anon, authenticated, service_role;
grant select, insert, update, delete on public.plantillas to authenticated;

create policy "Cada usuario maneja sus plantillas" on public.plantillas
  for all to authenticated
  using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));
