import { execFileSync } from "node:child_process";
import { defineConfig, devices } from "@playwright/test";

/**
 * Tests de punta a punta: la app compilada de verdad, contra el Supabase
 * local. Las claves salen de la CLI (son las locales, no secretas), nunca de
 * .env.local: así nunca tocan dev ni producción.
 */
const supabase = JSON.parse(
  execFileSync("npx", ["supabase", "status", "-o", "json"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }),
) as {
  API_URL: string;
  PUBLISHABLE_KEY: string;
  SECRET_KEY: string;
  MAILPIT_URL: string;
};

const PUERTO = 3100;
const EMAIL_E2E = "e2e@sopes.test";

// Lo que lee la app. Vacío cuenta como "no está" (ver src/config/env.ts):
// así PPI queda apagado aunque .env.local lo tenga.
const entorno = {
  NEXT_PUBLIC_SUPABASE_URL: supabase.API_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: supabase.PUBLISHABLE_KEY,
  SUPABASE_SERVICE_ROLE_KEY: supabase.SECRET_KEY,
  EMAILS_PERMITIDOS: EMAIL_E2E,
  PPI_API_BASE_URL: "",
  PPI_AUTHORIZED_CLIENT: "",
  PPI_CLIENT_KEY: "",
};
// Para los tests: crear el usuario y leer el código del mail.
process.env.E2E_SUPABASE_URL = supabase.API_URL;
process.env.E2E_SECRET_KEY = supabase.SECRET_KEY;
process.env.E2E_MAILPIT_URL = supabase.MAILPIT_URL;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: `http://localhost:${PUERTO}`,
    locale: "es-AR",
    timezoneId: "America/Argentina/Buenos_Aires",
    trace: "off",
  },
  // La app se usa casi siempre desde el celular.
  projects: [{ name: "celular", use: { ...devices["Pixel 7"] } }],
  webServer: {
    // Compila con estas claves: las NEXT_PUBLIC_ quedan fijas en el build.
    command: `npx next build && npx next start -p ${PUERTO}`,
    port: PUERTO,
    timeout: 300_000,
    reuseExistingServer: !process.env.CI,
    env: entorno,
  },
});
