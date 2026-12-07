# Arquitectura

Todo el código de Sopes sigue SOLID y 12-factor app. Este documento dice cómo se cumple cada punto y qué falta.

## Capas

| Carpeta                     | Responsabilidad                                          | Puede importar                           |
| --------------------------- | -------------------------------------------------------- | ---------------------------------------- |
| `src/domain`                | Entidades, reglas puras e interfaces (`puertos/`)        | `decimal.js`                             |
| `src/application`           | Casos de uso                                             | `domain`, `decimal.js`                   |
| `src/infrastructure`        | Brokers, logger y, más adelante, Supabase y cotizaciones | `domain`, `application`, `config`        |
| `src/config`                | Lectura y validación del entorno                         | `zod`                                    |
| `src/app`, `src/components` | Presentación                                             | `infrastructure` solo por `container.ts` |

`tests/arquitectura.test.ts` hace fallar el CI si `domain`, `application` o la presentación rompen estas reglas.

## SOLID

| Principio                 | Cómo se cumple                                                                                                    |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Responsabilidad única     | Una capa por tipo de cambio y un archivo por caso de uso.                                                         |
| Abierto/cerrado           | Un broker nuevo es un archivo nuevo más una línea en `container.ts`. Ni el registro ni los demás brokers cambian. |
| Sustitución de Liskov     | Todo broker pasa `tests/contrato-broker.ts`. `PpiAdapter` todavía no está implementado, por eso no se registra.   |
| Segregación de interfaces | `BrokerAdapter` se compone de cuatro interfaces chicas; los repositorios y las cotizaciones tienen la suya.       |
| Inversión de dependencias | Los casos de uso reciben interfaces del dominio. Las implementaciones se eligen solo en `container.ts`.           |

## 12-factor

| Factor                 | Estado    | Cómo se cumple                                                                                                   |
| ---------------------- | --------- | ---------------------------------------------------------------------------------------------------------------- |
| 1. Codebase            | Listo     | Un repo, una app.                                                                                                |
| 2. Dependencias        | Listo     | `package-lock.json` y `npm ci`. Node en `.nvmrc` (24, el que usa el CI) y `engines` (24 o superior).             |
| 3. Config              | Listo     | Solo variables de entorno, validadas al arrancar por `src/config/env.ts`. Sin valores por defecto.               |
| 4. Servicios de apoyo  | Parcial   | Supabase y PPI se configuran por URL. Falta elegir la API de cotizaciones.                                       |
| 5. Build, release, run | Parcial   | El CI construye sin secretos. Falta conectar Vercel para el release.                                             |
| 6. Procesos            | Listo     | Nada se guarda en memoria entre requests; el estado va a Postgres.                                               |
| 7. Port binding        | Listo     | `npm start` escucha en `PORT`.                                                                                   |
| 8. Concurrencia        | Pendiente | Las Edge Functions existen vacías. Falta implementarlas y programarlas con `pg_cron`.                            |
| 9. Disposability       | Parcial   | El contrato de los repositorios exige guardado idempotente. Falta la implementación.                             |
| 10. Paridad dev/prod   | Parcial   | `supabase/` permite levantar la base local. Faltan las primeras migraciones.                                     |
| 11. Logs               | Parcial   | `src/infrastructure/logger.ts` emite JSON por línea a stdout. Falta usarlo: todavía no hay procesos que logueen. |
| 12. Procesos admin     | Listo     | Scripts versionados en `scripts/` y cambios de base solo por migraciones.                                        |

### Límite conocido

Next.js incrusta las variables `NEXT_PUBLIC_*` en el código del navegador durante el build. Cuando el navegador las use, cada entorno va a necesitar su propio build.
