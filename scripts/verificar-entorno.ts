import { entorno } from "../src/config/env.ts";

try {
  const { ppi } = entorno();
  console.log(`Configuración completa (PPI: ${ppi ? "sí" : "no"}).`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
