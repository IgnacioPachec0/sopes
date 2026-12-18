import type Decimal from "decimal.js";
import type { Dinero } from "@/domain/dinero";
import { esFechaValida } from "@/domain/fecha";

interface Base {
  id: string;
  cuentaId: string;
  /** Siempre positivo: el signo lo da `tipo`. */
  dinero: Dinero;
  /** Fecha calendario de Argentina, YYYY-MM-DD. */
  fecha: string;
  nota: string;
  /** Pesos por dólar MEP al registrarlo, si había cotización. */
  cotizacionMep?: Decimal;
}

export interface GastoOIngreso extends Base {
  tipo: "gasto" | "ingreso";
  categoriaId?: string;
}

/** Entre cuentas propias. Si cambia la moneda, llega un monto distinto. */
export interface Transferencia extends Base {
  tipo: "transferencia";
  cuentaDestinoId: string;
  dineroDestino: Dinero;
}

export type Movimiento = GastoOIngreso | Transferencia;

type SinAutomaticos<T> = T extends unknown
  ? Omit<T, "id" | "cotizacionMep">
  : never;

/** Lo que carga el usuario. El id y la cotización los pone la app. */
export type DatosMovimiento = SinAutomaticos<Movimiento>;

function validarMonto({ monto }: Dinero): void {
  if (!monto.isFinite() || !monto.greaterThan(0)) {
    throw new RangeError("El monto tiene que ser mayor a cero");
  }
  if (monto.decimalPlaces() > 2) {
    throw new RangeError("El monto puede tener hasta dos decimales");
  }
}

export function crearMovimiento(datos: Movimiento): Movimiento {
  validarMonto(datos.dinero);
  if (!esFechaValida(datos.fecha)) {
    throw new RangeError(`Fecha inválida: ${datos.fecha}`);
  }
  if (datos.tipo === "transferencia") {
    const { dinero, dineroDestino } = datos;
    validarMonto(dineroDestino);
    if (datos.cuentaId === datos.cuentaDestinoId) {
      throw new RangeError("Las cuentas tienen que ser distintas");
    }
    if (
      dinero.moneda === dineroDestino.moneda &&
      !dinero.monto.equals(dineroDestino.monto)
    ) {
      throw new RangeError("En la misma moneda, llega lo mismo que sale");
    }
  }
  return { ...datos, nota: datos.nota.trim() };
}
