import Decimal from "decimal.js";
import type { Cuenta } from "@/domain/cuenta";
import { type Dinero, dinero, type Moneda } from "@/domain/dinero";
import { rangoDelMes } from "@/domain/fecha";
import { efectoEn, type Movimiento } from "@/domain/movimiento";
import { patrimonioEnUsd } from "@/domain/patrimonio";

/** Cuánto cambió el saldo de una cuenta por un movimiento. */
function cambioEnCuenta(cuentaId: string, m: Movimiento): Decimal {
  if (m.tipo === "transferencia") {
    if (m.cuentaId === cuentaId) return m.dinero.monto.negated();
    if (m.cuentaDestinoId === cuentaId) return m.dineroDestino.monto;
    return new Decimal(0);
  }
  if (m.cuentaId !== cuentaId) return new Decimal(0);
  return m.tipo === "gasto" ? m.dinero.monto.negated() : m.dinero.monto;
}

/**
 * El patrimonio en USD al cierre de cada mes (YYYY-MM): parte del saldo de
 * hoy y deshace los movimientos posteriores a ese cierre. Todo al MEP de hoy,
 * así la curva muestra cuánto juntaste y no cuánto se movió el dólar.
 * `movimientos` tiene que incluir todos los posteriores al primer mes.
 */
export function patrimonioPorMes(
  cuentas: Cuenta[],
  movimientos: Movimiento[],
  meses: string[],
  mep: Decimal,
): { mes: string; total: Dinero }[] {
  return meses.map((mes) => {
    const { hasta } = rangoDelMes(mes);
    const posteriores = movimientos.filter((m) => m.fecha > hasta);
    const saldos = cuentas.map((cuenta) =>
      dinero(
        posteriores.reduce(
          (saldo, m) => saldo.minus(cambioEnCuenta(cuenta.id, m)),
          cuenta.saldo.monto,
        ),
        cuenta.saldo.moneda,
      ),
    );
    return { mes, total: patrimonioEnUsd(saldos, mep) };
  });
}

export interface ResumenMes {
  ingresos: Decimal;
  gastos: Decimal;
  /** Qué parte de lo que entró no se gastó. Sin ingresos, no hay ahorro. */
  ahorro?: Decimal;
}

/**
 * Ingresos y gastos en la moneda pedida (las transferencias no cuentan).
 * Un movimiento que no se puede convertir por falta de MEP se deja afuera.
 */
export function resumenDelMes(
  movimientos: Movimiento[],
  moneda: Moneda,
  mep?: Decimal,
): ResumenMes {
  let ingresos = new Decimal(0);
  let gastos = new Decimal(0);
  for (const m of movimientos) {
    const efecto = efectoEn(moneda, m, mep);
    if (!efecto) continue;
    if (m.tipo === "ingreso") ingresos = ingresos.plus(efecto);
    if (m.tipo === "gasto") gastos = gastos.minus(efecto);
  }
  const ahorro = ingresos.greaterThan(0)
    ? ingresos.minus(gastos).div(ingresos)
    : undefined;
  return { ingresos, gastos, ahorro };
}
