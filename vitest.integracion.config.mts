import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Siempre contra el Supabase local: las claves salen de la CLI, no del entorno.
const estado = JSON.parse(
  execFileSync("npx", ["supabase", "status", "-o", "json"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }),
) as Record<string, string>;

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["tests/integracion/**/*.int.ts"],
    env: {
      API_URL: estado.API_URL,
      PUBLISHABLE_KEY: estado.PUBLISHABLE_KEY,
      SECRET_KEY: estado.SECRET_KEY,
    },
  },
});
