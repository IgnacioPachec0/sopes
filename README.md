<p align="center">
  <img src="public/brand/banner.svg" alt="Sopes: tu plata, clara. En pesos y en dólares MEP." width="100%">
</p>

<p align="center">
  <a href="https://github.com/IgnacioPachec0/sopes/actions/workflows/ci.yml"><img src="https://github.com/IgnacioPachec0/sopes/actions/workflows/ci.yml/badge.svg?branch=dev" alt="Estado del CI"></a>
  <img src="https://img.shields.io/badge/Next.js-16-0B0F17?logo=nextdotjs&logoColor=white" alt="Next.js 16">
  <img src="https://img.shields.io/badge/TypeScript-5-6366F1?logo=typescript&logoColor=white" alt="TypeScript 5">
  <img src="https://img.shields.io/badge/Supabase-Postgres-10B981?logo=supabase&logoColor=white" alt="Supabase">
</p>

<h2 align="center">Tu plata, clara.</h2>

<p align="center">
  Sopes junta tus gastos en pesos y dólares, tu cartera de PPI,<br>
  y te dice <strong>cuánto tenés de verdad, en dólares MEP</strong>.
</p>

## Qué hace

Cobrás en pesos, ahorrás en dólares e invertís en un broker. Sopes lo pone todo en un solo número.

- 💸 **Gastos en pesos y en dólares.** Anotás cada uno en su moneda, sin hacer cuentas.
- 📈 **Tu cartera de PPI, al día.** Se sincroniza sola. Chau planilla.
- 💵 **Tu patrimonio en USD MEP.** Todo lo que tenés, en una moneda que podés comparar mes a mes.
- 🎯 **Presupuestos.** Ponés un tope y sabés cuánto te queda antes de pasarte.
- 📱 **En tu celular, sin tienda.** Es una PWA: la instalás desde el navegador.

> 🚧 Sopes está en construcción. En el [roadmap](#roadmap) ves qué está listo y qué viene.

## Conocé al Compañero

<p align="center">
  <img src="public/brand/companero.svg" alt="El Compañero: una mascota verde que guiña un ojo, con una bolsa de ahorros en una mano y una moneda en la otra" width="200">
</p>

<p align="center">
  <em>Te guiña un ojo cuando ahorrás y no te reta cuando pedís delivery.<br>Lleva la cuenta de los dos.</em>
</p>

## Marca

|                                           Color, sobre oscuro                                            |                                          Color, sobre claro                                          |
| :------------------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------------------: |
|    <img src="public/brand/muestra-logo-color.svg" alt="Logo a color sobre fondo oscuro" width="360">     |   <img src="public/brand/muestra-logo-light.svg" alt="Logo a color sobre fondo claro" width="360">   |
|                                             **Mono blanco**                                              |                                           **Mono oscuro**                                            |
| <img src="public/brand/muestra-logo-mono-white.svg" alt="Logo en blanco sobre fondo oscuro" width="360"> | <img src="public/brand/muestra-logo-mono-dark.svg" alt="Logo oscuro sobre fondo blanco" width="360"> |

**Paleta**

|                 Esmeralda                  |                   Índigo                   |                   Ámbar                    |                   Fondo                    |
| :----------------------------------------: | :----------------------------------------: | :----------------------------------------: | :----------------------------------------: |
| ![#10B981](public/brand/paleta-10B981.svg) | ![#6366F1](public/brand/paleta-6366F1.svg) | ![#F59E0B](public/brand/paleta-F59E0B.svg) | ![#0B0F17](public/brand/paleta-0B0F17.svg) |
|                 `#10B981`                  |                 `#6366F1`                  |                 `#F59E0B`                  |                 `#0B0F17`                  |

**Tipografía:** Nunito para los títulos, Source Sans 3 para el texto.

## Stack

| Parte        | Con qué                                               |
| ------------ | ----------------------------------------------------- |
| **App**      | Next.js 16, React 19 y TypeScript                     |
| **Interfaz** | Tailwind CSS 4 y shadcn/ui                            |
| **Datos**    | Supabase (Postgres y Edge Functions)                  |
| **Cálculos** | decimal.js, para no perder centavos                   |
| **Calidad**  | Vitest, ESLint, Prettier y gitleaks en GitHub Actions |

## Arquitectura

SOLID y 12-factor son obligatorios, y hay tests que hacen fallar el CI si se rompe la separación entre capas. Sumar un broker es un archivo nuevo y una línea.

Los detalles, en [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md).

## 🚀 Cómo correrlo

Requiere Node 24 o superior.

```bash
npm ci
```

```bash
cp .env.example .env.local
```

**`.env.local` nunca se commitea.** Ahí van tus claves, y ahí se quedan.

Completá en `.env.local` las variables de Supabase y `EMAILS_PERMITIDOS`, la lista de quiénes pueden entrar. Las de PPI son opcionales por ahora. Si falta una obligatoria, la app no arranca y dice cuál es. Para revisarlo sin levantar la app:

```bash
npm run env:check
```

```bash
npm run dev
```

Abrí http://localhost:3000.

Para usar una base local en vez de un proyecto en la nube, con Docker abierto, `npm run db:start` muestra la URL y las claves locales.

### Comandos

| Comando                    | Qué hace                            |
| -------------------------- | ----------------------------------- |
| `npm run dev`              | Servidor de desarrollo              |
| `npm run build`            | Build de producción                 |
| `npm start`                | Sirve el build (respeta `PORT`)     |
| `npm run lint`             | ESLint                              |
| `npm run typecheck`        | TypeScript                          |
| `npm test`                 | Tests                               |
| `npm run db:start`         | Levanta Supabase local              |
| `npm run db:stop`          | Apaga Supabase local                |
| `npm run test:db`          | Tests de permisos de la base        |
| `npm run test:integracion` | Tests contra Supabase local         |
| `npm run format`           | Formatea con Prettier               |
| `npm run env:check`        | Revisa la configuración del entorno |

## Cómo trabajamos

`feature → dev → main`, siempre con PR y CI en verde. Las reglas, en [CONTRIBUTING.md](CONTRIBUTING.md).

Ningún secreto va en el código ni en git. El CI corre gitleaks sobre todo el historial.

## Roadmap

- [x] **Fase 0:** marca y diseño
- [x] **Fase 1:** base técnica
- [x] **Fase 2:** base de datos, login y cotizaciones MEP
- [x] **Fase 3, el MVP:** gastos, cuentas, presupuestos y patrimonio en USD MEP
- [x] **Fase 4:** sincronización con PPI
- [ ] **Fase 5, la versión 1.0** (en curso)
  - [x] Producción en Vercel, Supabase separado para dev y producción, mails con SMTP propio
  - [x] Exportar los movimientos a CSV
  - [ ] Borrar la cuenta con todos sus datos y claves
  - [ ] Bienvenida de 3 pasos con el Compañero
  - [ ] Funcionar sin señal
  - [ ] Tests de punta a punta y de accesibilidad
  - [ ] Migraciones a producción desde el CI
  - [ ] Dependencias al día, backups, changelog y versión 1.0.0
- [ ] **Fase 6:** extras a futuro, como tarjetas en cuotas y valores en términos reales
