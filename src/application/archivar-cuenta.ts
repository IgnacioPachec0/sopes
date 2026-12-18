import { puedeArchivarse } from "@/domain/cuenta";
import type { RepositorioCuentas } from "@/domain/puertos/repositorios";

/**
 * Archiva una cuenta en cero, o la vuelve a activar. Archivar es reversible:
 * los movimientos no se tocan.
 */
export function archivarCuenta(deps: { cuentas: RepositorioCuentas }) {
  return async (id: string, archivada: boolean): Promise<void> => {
    const cuenta = (await deps.cuentas.listar()).find((c) => c.id === id);
    if (!cuenta) throw new RangeError("Esa cuenta ya no existe.");
    if (archivada && !puedeArchivarse(cuenta)) {
      throw new RangeError(
        "Para archivarla, dejala en cero: transferí lo que queda a otra cuenta.",
      );
    }
    await deps.cuentas.archivar(id, archivada);
  };
}
