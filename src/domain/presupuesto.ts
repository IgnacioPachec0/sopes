import Decimal from "decimal.js";
import { efectoEn, type Movimiento } from "@/domain/movimiento";

/** Un tope mensual de gasto para una categoría, en USD. */
export interface Presupuesto {
  categoriaId: string;
  /** Desde qué mes rige (YYYY-MM). Sigue rigiendo hasta que se cambie. */
  mes: string;
  montoUsd: Decimal;
}

export function crearPresupuesto(datos: Presupuesto): Presupuesto {
  const { montoUsd } = datos;
  if (!montoUsd.isFinite() || !montoUsd.greaterThan(0)) {
    throw new RangeError("El tope tiene que ser mayor a cero");
  }
  if (montoUsd.decimalPlaces() > 2) {
    throw new RangeError("El tope puede tener hasta dos decimales");
  }
  return datos;
}

/**
 * Los que rigen en `mes`: para cada categoría, el último fijado ese mes o
 * antes. Así no hay que volver a cargarlos todos los meses.
 */
export function presupuestosVigentes(
  presupuestos: Presupuesto[],
  mes: string,
): Presupuesto[] {
  const porCategoria = new Map<string, Presupuesto>();
  for (const p of presupuestos) {
    if (p.mes > mes) continue;
    const actual = porCategoria.get(p.categoriaId);
    if (!actual || p.mes > actual.mes) porCategoria.set(p.categoriaId, p);
  }
  return [...porCategoria.values()];
}

/** A partir de qué proporción avisamos que se está por pasar. */
export const UMBRAL_CERCA = new Decimal(0.9);

export type EstadoPresupuesto = "saludable" | "cerca" | "excedido";

export interface Avance {
  /** Gastado / tope: 1 es justo el tope. */
  proporcion: Decimal;
  estado: EstadoPresupuesto;
}

export function avance(tope: Decimal, gastado: Decimal): Avance {
  const proporcion = gastado.div(tope);
  const estado = proporcion.greaterThan(1)
    ? "excedido"
    : proporcion.greaterThanOrEqualTo(UMBRAL_CERCA)
      ? "cerca"
      : "saludable";
  return { proporcion, estado };
}

/**
 * Lo gastado en USD por categoría, cada gasto al MEP de su día. Los gastos
 * que no se pueden convertir (sin MEP) no se suman.
 */
export function gastadoPorCategoria(
  movimientos: Movimiento[],
  mepDeRespaldo?: Decimal,
): Map<string, Decimal> {
  const gastado = new Map<string, Decimal>();
  for (const m of movimientos) {
    if (m.tipo !== "gasto" || !m.categoriaId) continue;
    const efecto = efectoEn("USD", m, mepDeRespaldo);
    if (!efecto) continue;
    const previo = gastado.get(m.categoriaId) ?? new Decimal(0);
    gastado.set(m.categoriaId, previo.minus(efecto));
  }
  return gastado;
}
