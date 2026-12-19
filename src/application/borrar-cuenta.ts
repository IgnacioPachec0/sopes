import type { Autenticacion } from "@/domain/puertos/autenticacion";

/** Lo que hay que escribir para confirmar. */
export const PALABRA_PARA_BORRAR = "BORRAR";

/**
 * Borra la cuenta del usuario con todos sus datos. Como no tiene vuelta
 * atrás, pide que escriba la palabra de confirmación; si no coincide, no
 * borra nada y devuelve `false`.
 */
export function borrarCuenta(deps: { autenticacion: Autenticacion }) {
  return async (confirmacion: string): Promise<boolean> => {
    if (confirmacion.trim().toUpperCase() !== PALABRA_PARA_BORRAR) return false;
    await deps.autenticacion.borrarCuenta();
    return true;
  };
}
