import type Decimal from "decimal.js";
import type { DatosMovimiento, Movimiento } from "@/domain/movimiento";
import type { LectorCuentas } from "@/domain/puertos/repositorios";

export interface DatosGasto {
  cuentaId: string;
  categoriaId: string;
  monto: Decimal;
  fecha: string;
  nota?: string;
}

/**
 * La carga rápida: el usuario dice cuánto, de qué cuenta y en qué. La moneda
 * sale de la cuenta, así un gasto nunca queda en otra moneda que su cuenta.
 */
export function registrarGasto(deps: {
  cuentas: LectorCuentas;
  registrarMovimiento: (datos: DatosMovimiento) => Promise<Movimiento>;
}) {
  return async ({
    cuentaId,
    categoriaId,
    monto,
    fecha,
    nota = "",
  }: DatosGasto): Promise<Movimiento> => {
    const cuenta = (await deps.cuentas.listar()).find((c) => c.id === cuentaId);
    if (!cuenta) throw new RangeError("Esa cuenta ya no existe.");
    return deps.registrarMovimiento({
      tipo: "gasto",
      cuentaId,
      categoriaId,
      dinero: { monto, moneda: cuenta.saldo.moneda },
      fecha,
      nota,
    });
  };
}
