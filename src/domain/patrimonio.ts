import type Decimal from "decimal.js";
import { type Dinero, dinero, sumar } from "@/domain/dinero";

/** Suma montos en pesos y dólares, expresados en USD al MEP (pesos por dólar). */
export function patrimonioEnUsd(montos: Dinero[], mep: Decimal): Dinero {
  if (!mep.isFinite() || !mep.greaterThan(0)) {
    throw new RangeError("La cotización MEP tiene que ser mayor a cero");
  }
  return montos
    .map((d) => (d.moneda === "USD" ? d : dinero(d.monto.div(mep), "USD")))
    .reduce(sumar, dinero(0, "USD"));
}

/** El mismo monto en la otra moneda, al MEP: pesos → dólares y al revés. */
export function aOtraMoneda(d: Dinero, mep: Decimal): Dinero {
  if (!mep.isFinite() || !mep.greaterThan(0)) {
    throw new RangeError("La cotización MEP tiene que ser mayor a cero");
  }
  return d.moneda === "ARS"
    ? dinero(d.monto.div(mep), "USD")
    : dinero(d.monto.times(mep), "ARS");
}
