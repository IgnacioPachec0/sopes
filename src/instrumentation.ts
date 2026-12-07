import { entorno } from "@/config/env";

/** Corre una vez al arrancar el servidor: si falta configuración, no arranca. */
export function register() {
  entorno();
}
