import type { Dinero } from "@/domain/dinero";

export type TipoCuenta = "efectivo" | "banco" | "billetera" | "inversion";

export interface Cuenta {
  id: string;
  nombre: string;
  tipo: TipoCuenta;
  saldo: Dinero;
}

/** Una cuenta nueva: su saldo es el inicial, todavía sin movimientos. */
export function crearCuenta(datos: Cuenta): Cuenta {
  const nombre = datos.nombre.trim();
  if (!nombre) throw new RangeError("La cuenta necesita un nombre");
  const { monto } = datos.saldo;
  if (!monto.isFinite() || monto.decimalPlaces() > 2) {
    throw new RangeError("El saldo inicial no es válido");
  }
  return { ...datos, nombre };
}
