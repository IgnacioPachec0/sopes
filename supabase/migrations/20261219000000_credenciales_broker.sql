-- Qué broker conectó cada usuario. Las claves NO están en esta tabla: van
-- cifradas en Vault y acá solo queda la referencia (secreto_id). Nadie las lee
-- desde la app: entran por guardar_credenciales_broker y solo los workers, con
-- el service role, las descifran.

create table public.credenciales_broker (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  -- El id del adaptador (BrokerAdapter.id), p. ej. 'ppi'.
  broker text not null check (broker ~ '^[a-z0-9-]+$'),
  secreto_id uuid not null,
  -- 'activa' hasta que una sincronización diga que el broker las rechaza.
  estado text not null default 'activa' check (estado in ('activa', 'rechazada')),
  conectada_en timestamptz not null default now(),
  unique (usuario_id, broker)
);

alter table public.credenciales_broker enable row level security;
revoke all on public.credenciales_broker from anon, authenticated, service_role;

-- El usuario ve qué conectó, pero no secreto_id: no le sirve y es mejor no
-- exponerlo. Escribe solo con las funciones de abajo.
grant select (id, broker, estado, conectada_en) on public.credenciales_broker to authenticated;
create policy "Cada usuario ve sus brokers" on public.credenciales_broker
  for select to authenticated using (usuario_id = (select auth.uid()));

-- Guarda (o reemplaza) las claves del usuario de la sesión. security definer:
-- corre como el dueño de la función, que sí puede escribir en Vault. El
-- usuario sale de auth.uid(), así que nadie puede guardar claves de otro.
create function public.guardar_credenciales_broker(p_broker text, p_credenciales text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_usuario uuid := auth.uid();
  v_secreto uuid;
begin
  if v_usuario is null then
    raise exception 'Hace falta una sesión' using errcode = '42501';
  end if;
  if coalesce(btrim(p_credenciales), '') = '' then
    raise exception 'Faltan las credenciales' using errcode = '22023';
  end if;

  select secreto_id into v_secreto
  from public.credenciales_broker
  where usuario_id = v_usuario and broker = p_broker;

  if v_secreto is null then
    -- El nombre en Vault tiene que ser único: usuario + broker lo es.
    v_secreto := vault.create_secret(
      p_credenciales,
      format('broker:%s:%s', v_usuario, p_broker),
      'Credenciales de un broker, cargadas desde Sopes'
    );
    insert into public.credenciales_broker (usuario_id, broker, secreto_id)
    values (v_usuario, p_broker, v_secreto);
  else
    perform vault.update_secret(v_secreto, p_credenciales);
    update public.credenciales_broker
    set estado = 'activa', conectada_en = now()
    where usuario_id = v_usuario and broker = p_broker;
  end if;
end;
$$;

-- Desconecta. El trigger de abajo borra el secreto de Vault.
create function public.desconectar_broker(p_broker text)
returns void
language sql security definer set search_path = '' as $$
  delete from public.credenciales_broker
  where usuario_id = auth.uid() and broker = p_broker;
$$;

-- Cada vez que se borra una fila (al desconectar, o en cascada si se borra el
-- usuario), el secreto de Vault se va con ella: no queda ninguna clave suelta.
create function private.borrar_secreto_broker() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from vault.secrets where id = old.secreto_id;
  return old;
end;
$$;
revoke all on function private.borrar_secreto_broker() from public;

create trigger borrar_secreto_broker
after delete on public.credenciales_broker
for each row execute function private.borrar_secreto_broker();

-- Las funciones nacen ejecutables por cualquiera: se restringe a la sesión.
revoke all on function public.guardar_credenciales_broker(text, text) from public, anon;
revoke all on function public.desconectar_broker(text) from public, anon;
grant execute on function public.guardar_credenciales_broker(text, text) to authenticated;
grant execute on function public.desconectar_broker(text) to authenticated;
