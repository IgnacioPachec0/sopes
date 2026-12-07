import type { Dinero } from "@/domain/dinero";
import { esFechaValida } from "@/domain/fecha";

/** Gasto o ingreso cargado a mano. */
export interface Movimiento {
  id: string;
  cuentaId: string;
  tipo: "gasto" | "ingreso";
  /** Siempre positivo: el signo lo da `tipo`. */
  dinero: Dinero;
  /** Fecha calendario de Argentina, YYYY-MM-DD. */
  fecha: string;
  descripcion: string;
}

export function crearMovimiento(datos: Movimiento): Movimiento {
  const { monto } = datos.dinero;
  if (!monto.isFinite() || !monto.greaterThan(0)) {
    throw new RangeError("El monto tiene que ser mayor a cero");
  }
  if (!esFechaValida(datos.fecha)) {
    throw new RangeError(`Fecha inválida: ${datos.fecha}`);
  }
  return { ...datos, descripcion: datos.descripcion.trim() };
}
