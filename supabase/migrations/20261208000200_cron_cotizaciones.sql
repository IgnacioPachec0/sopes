-- Cada 10 minutos llama a la Edge Function sync-cotizaciones. La URL y la clave
-- salen de Vault (sync_cotizaciones_url y cron_secret), nunca de este archivo.

create extension if not exists pg_cron;
create extension if not exists pg_net;

create function private.invocar_sync_cotizaciones() returns void
language plpgsql security definer set search_path = '' as $$
declare
  destino text;
  clave text;
begin
  select decrypted_secret into destino
    from vault.decrypted_secrets where name = 'sync_cotizaciones_url';
  select decrypted_secret into clave
    from vault.decrypted_secrets where name = 'cron_secret';

  if destino is null or clave is null then
    raise log 'sync-cotizaciones: faltan secretos en Vault, no se ejecuta';
    return;
  end if;

  perform net.http_post(
    url := destino,
    headers := jsonb_build_object('x-cron-secret', clave),
    timeout_milliseconds := 20000
  );
end;
$$;
revoke all on function private.invocar_sync_cotizaciones() from public;

select cron.schedule(
  'sync-cotizaciones', '*/10 * * * *',
  'select private.invocar_sync_cotizaciones()'
);
