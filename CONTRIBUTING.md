# Cómo trabajamos

## Ramas

`feature → dev → main`

1. Cada cambio sale de `dev`, en su propia rama.
2. Se abre un PR contra `dev` y se mergea con el CI en verde.
3. Para publicar, se abre un PR de `dev` a `main`.

Nadie pushea directo a `dev` ni a `main`.

## Dependencias

`package-lock.json` siempre va commiteado. Se instala con `npm ci`, que falla si no coincide con `package.json`. `npm install` se usa solo para agregar o actualizar paquetes.

## Configuración y secretos

Lo que se commitea queda en el historial, aunque después se borre. Por eso:

- Claves, tokens, URLs e IDs de proyectos van solo en variables de entorno: `.env.local` en cada máquina, y las variables del hosting en producción.
- `.env.example` lleva los nombres, sin valores.
- En GitHub Actions se usan `${{ secrets.NOMBRE }}` para secretos y `${{ vars.NOMBRE }}` para el resto.
- Si se filtra una clave, primero se revoca. Borrarla del código no alcanza.

## GitHub Actions

Cada job y cada step lleva un `name` que dice qué hace.

## Código

SOLID y 12-factor son obligatorios. Ver [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md).
