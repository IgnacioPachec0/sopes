# Arquitectura

Todo el código de Sopes sigue SOLID y 12-factor app. Este documento dice cómo se cumple cada punto y qué falta.

## Capas

| Carpeta                     | Responsabilidad                                   | Puede importar                           |
| --------------------------- | ------------------------------------------------- | ---------------------------------------- |
| `src/domain`                | Entidades, reglas puras e interfaces (`puertos/`) | `decimal.js`                             |
| `src/application`           | Casos de uso                                      | `domain`, `decimal.js`                   |
| `src/infrastructure`        | Supabase, brokers y logger                        | `domain`, `application`, `config`        |
| `src/config`                | Lectura y validación del entorno                  | `zod`                                    |
| `src/app`, `src/components` | Presentación                                      | `infrastructure` solo por `container.ts` |

`tests/arquitectura.test.ts` hace fallar el CI si `domain`, `application` o la presentación rompen estas reglas.

## SOLID

| Principio                 | Cómo se cumple                                                                                                                                                                            |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Responsabilidad única     | Una capa por tipo de cambio y un archivo por caso de uso.                                                                                                                                 |
| Abierto/cerrado           | Un broker nuevo es un archivo nuevo más una línea en `container.ts`. Ni el registro ni los demás brokers cambian.                                                                         |
| Sustitución de Liskov     | Todo broker pasa `tests/contrato-broker.ts` y todo proveedor de cotizaciones, `tests/contrato-cotizaciones.ts`. `PpiAdapter` lo pasa contra un PPI de mentira (`tests/ppi/ppi-falso.ts`). |
| Segregación de interfaces | `BrokerAdapter` se compone de cuatro interfaces chicas; los repositorios separan lectura de escritura.                                                                                    |
| Inversión de dependencias | Los casos de uso reciben interfaces del dominio. Las implementaciones se eligen solo en `container.ts`.                                                                                   |

## Datos y permisos

- Los montos son `numeric` en la base y `Decimal` en el código. Se leen como texto, porque como número JSON perderían precisión.
- Hay dos barreras: los grants dicen qué tablas puede usar cada rol, y RLS, qué filas. `supabase/tests/rls.test.sql` prueba que nadie vea ni toque lo de otro.
- La app lee y escribe con la sesión del usuario. El service role solo da de alta usuarios y guarda cotizaciones.

## Login

1. El usuario pide un código. Si su email no está en `EMAILS_PERMITIDOS`, no pasa nada.
2. Si está, la app crea el usuario cuando hace falta y Supabase manda el código por mail. Es un código y no un link porque en iPhone el link abriría Safari en vez de la app instalada.
3. `src/proxy.ts` renueva la sesión y manda al login a quien no la tenga o no esté en la lista.

El registro público de Supabase **tiene que estar cerrado**: la clave pública viaja al navegador, y sin eso cualquiera podría crearse un usuario salteando la lista. Sacar a alguien de la lista le corta la app, pero para cortarle también la API hay que borrar su usuario en Supabase.

## Cotizaciones

`pg_cron` llama cada 10 minutos a la Edge Function `sync-cotizaciones`, que trae MEP, oficial y blue de una API con el formato de dolarapi.com. Para valuar se usa el MEP a la venta.

| Dónde                    | Nombre                  | Qué es                                |
| ------------------------ | ----------------------- | ------------------------------------- |
| Secrets de Edge Function | `COTIZACIONES_API_URL`  | URL de la API de cotizaciones         |
| Secrets de Edge Function | `CRON_SECRET`           | Clave al azar que autoriza la llamada |
| Vault                    | `cron_secret`           | La misma clave                        |
| Vault                    | `sync_cotizaciones_url` | URL de la Edge Function               |

Si faltan los de Vault, el cron no hace nada.

## Brokers

Cada usuario conecta su broker desde Inversiones. Las claves:

1. Viajan una sola vez del navegador al servidor, que las prueba contra el broker (`conectarBroker`).
2. Si andan, van a `guardar_credenciales_broker`, que las cifra en Vault. La tabla `credenciales_broker` solo guarda la referencia, y la sesión no puede leerla ni leer Vault.
3. Solo los workers, con el service role, las descifran para sincronizar.

Nunca pasan por variables de entorno. Las variables de PPI configuran a la app, igual para todos los usuarios:

| Variable                | Qué es                                                                                                     |
| ----------------------- | ---------------------------------------------------------------------------------------------------------- |
| `PPI_API_BASE_URL`      | Sandbox `https://clientapisbx.portfoliopersonal.com`, producción `https://clientapi.portfoliopersonal.com` |
| `PPI_AUTHORIZED_CLIENT` | Identifica al programa que se conecta (cabecera `AuthorizedClient`)                                        |
| `PPI_CLIENT_KEY`        | Su clave de cliente (cabecera `ClientKey`); cambia entre sandbox y producción                              |

### Sincronización (sync-brokers)

`pg_cron` llama a la Edge Function `sync-brokers` cada 15 minutos de 11 a 17 h (lunes a viernes) y al cierre, a las 17:30. La función reusa el código de `src/` con el import map de su `deno.json`: el mismo `PpiAdapter` que valida las claves. Por eso todo lo que alcanza una Edge Function tiene que correr en Deno (lo revisa `tests/arquitectura.test.ts`).

Por cada conexión activa trae saldos, posiciones y los movimientos de los últimos 30 días, y los guarda con `guardar_sync_broker`: saldos y posiciones se reemplazan, los movimientos se suman sin duplicar y queda una fila en `sync_runs`. Si el broker rechaza las claves, la conexión pasa a `rechazada` y no se reintenta hasta que el usuario las cargue de nuevo.

| Dónde                    | Nombre                                                        | Qué es                           |
| ------------------------ | ------------------------------------------------------------- | -------------------------------- |
| Secrets de Edge Function | `PPI_API_BASE_URL`, `PPI_AUTHORIZED_CLIENT`, `PPI_CLIENT_KEY` | Los mismos valores que en Vercel |
| Secrets de Edge Function | `CRON_SECRET`                                                 | El de cotizaciones               |
| Vault                    | `sync_brokers_url`                                            | URL de la Edge Function          |

## Entornos

| Rama   | Vercel                    | Supabase               | Para qué                   |
| ------ | ------------------------- | ---------------------- | -------------------------- |
| `main` | Production, `sopes-three` | `cjaphmoozmivmbxldobe` | Datos reales               |
| `dev`  | Preview fijo, `sopes-dev` | `etbvmekyugultaloqaom` | Probar antes de producción |
| local  | `npm run dev`             | `supabase start`       | Desarrollo y tests         |

- Vercel deploya solo con cada push; las variables de cada Supabase están en Vercel, separadas por entorno (Production y Preview). Ningún valor está en el repo.
- La auth de cada proyecto en la nube sale de `remotes` en `supabase/config.jsonc` y se aplica con `npx supabase config push`. La CLI queda linkeada a dev; para producción, `--remote=cjaphmoozmivmbxldobe`.
- Una migración nueva va primero a dev (`npx supabase db push` con dev linkeado) y, cuando anda, a producción.
- Cada proyecto tiene sus propios secretos de Edge Function y de Vault (ver Cotizaciones); no se comparten.
- `main` está protegida: solo entra por PR con el CI en verde.

## 12-factor

| Factor                 | Estado  | Cómo se cumple                                                                                                   |
| ---------------------- | ------- | ---------------------------------------------------------------------------------------------------------------- |
| 1. Codebase            | Listo   | Un repo, una app.                                                                                                |
| 2. Dependencias        | Listo   | `package-lock.json` y `npm ci`. Node en `.nvmrc` (24, el que usa el CI) y `engines` (24 o superior).             |
| 3. Config              | Listo   | Solo variables de entorno, validadas al arrancar por `src/config/env.ts`. Sin valores por defecto.               |
| 4. Servicios de apoyo  | Listo   | Supabase, la URL de PPI y la API de cotizaciones se configuran por variables de entorno.                         |
| 5. Build, release, run | Listo   | El CI construye sin secretos; Vercel deploya cada rama y cada versión lleva un tag (`v0.2.0`).                   |
| 6. Procesos            | Listo   | Nada se guarda en memoria entre requests; el estado va a Postgres.                                               |
| 7. Port binding        | Listo   | `npm start` escucha en `PORT`.                                                                                   |
| 8. Concurrencia        | Parcial | `sync-cotizaciones` corre aparte de la web, cada 10 minutos, con `pg_cron`. Faltan las otras dos Edge Functions. |
| 9. Disposability       | Listo   | Guardar un movimiento y sincronizar cotizaciones son idempotentes: se pueden cortar y reintentar.                |
| 10. Paridad dev/prod   | Listo   | Mismas migraciones y config en local, el CI, dev y producción.                                                   |
| 11. Logs               | Listo   | La app y `sync-cotizaciones` emiten JSON por línea a stdout.                                                     |
| 12. Procesos admin     | Listo   | Scripts versionados en `scripts/` y cambios de base solo por migraciones.                                        |

### Límite conocido

Next.js incrusta las variables `NEXT_PUBLIC_*` en el código del navegador durante el build. Cuando el navegador las use, cada entorno va a necesitar su propio build.
