import type { Dinero } from "@/domain/dinero";

export type TipoCuenta = "efectivo" | "banco" | "billetera" | "inversion";

export interface Cuenta {
  id: string;
  nombre: string;
  tipo: TipoCuenta;
  saldo: Dinero;
  /** Archivada: no se le cargan movimientos, pero su historia queda. */
  archivada?: boolean;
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

export type GrupoCuentas = "liquidez" | "broker";

const GRUPO_POR_TIPO: Record<TipoCuenta, GrupoCuentas> = {
  efectivo: "liquidez",
  banco: "liquidez",
  billetera: "liquidez",
  inversion: "broker",
};

/**
 * Separa la plata del día a día (efectivo, bancos, billeteras) de la que está
 * en el broker. Cada grupo conserva el orden en que llegaron las cuentas.
 */
export function agruparCuentas(
  cuentas: Cuenta[],
): Record<GrupoCuentas, Cuenta[]> {
  const grupos: Record<GrupoCuentas, Cuenta[]> = { liquidez: [], broker: [] };
  for (const cuenta of cuentas)
    grupos[GRUPO_POR_TIPO[cuenta.tipo]].push(cuenta);
  return grupos;
}

/**
 * Solo se archiva una cuenta en cero: si no, esa plata desaparecería del
 * patrimonio. Lo que quede se transfiere antes a otra cuenta.
 */
export function puedeArchivarse(cuenta: Cuenta): boolean {
  return cuenta.saldo.monto.isZero();
}
