# Sopes

PWA de finanzas personales e inversiones para Argentina: gastos en pesos y dólares, sincronización con PPI y patrimonio en USD MEP.

## Cómo correrlo

Requiere Node 24 o superior.

```bash
npm ci
```

```bash
cp .env.example .env.local
```

Completá las variables de Supabase en `.env.local`. Las de PPI son opcionales por ahora. Si falta una obligatoria, la app no arranca y dice cuál es. Para revisarlo sin levantar la app:

```bash
npm run env:check
```

```bash
npm run dev
```

Abrí http://localhost:3000.

Para usar una base local en vez de un proyecto en la nube, con Docker abierto, `npx supabase start` muestra la URL y las claves locales.

## Comandos

| Comando             | Qué hace                            |
| ------------------- | ----------------------------------- |
| `npm run dev`       | Servidor de desarrollo              |
| `npm run build`     | Build de producción                 |
| `npm start`         | Sirve el build (respeta `PORT`)     |
| `npm run lint`      | ESLint                              |
| `npm run typecheck` | TypeScript                          |
| `npm test`          | Tests                               |
| `npm run format`    | Formatea con Prettier               |
| `npm run env:check` | Revisa la configuración del entorno |

## Arquitectura

SOLID y 12-factor son obligatorios. Ver [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md).

## Cómo trabajamos

Flujo de ramas (`feature → dev → main`) y reglas del repo: ver [CONTRIBUTING.md](CONTRIBUTING.md).

## Secretos

Ningún secreto va en el código ni en git: solo en `.env.local` (local) o en las variables de entorno del hosting. El CI corre gitleaks sobre todo el historial.
