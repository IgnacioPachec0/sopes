import {
  agruparCuentas,
  type Cuenta,
  type GrupoCuentas,
} from "@/domain/cuenta";
import type { LectorCuentas } from "@/domain/puertos/repositorios";

/** Las cuentas del usuario con su saldo, agrupadas para la pantalla Cuentas. */
export function listarCuentas(deps: { cuentas: LectorCuentas }) {
  return async (): Promise<Record<GrupoCuentas, Cuenta[]>> =>
    agruparCuentas(await deps.cuentas.listar());
}
