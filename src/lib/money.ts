import Decimal from "decimal.js";

export type Moneda = "ARS" | "USD";

export interface Dinero {
  monto: Decimal;
  moneda: Moneda;
}

const FORMATO: Record<Moneda, { simbolo: string; decimales: number }> = {
  ARS: { simbolo: "$", decimales: 2 },
  USD: { simbolo: "USD", decimales: 0 },
};

export function dinero(monto: Decimal.Value, moneda: Moneda): Dinero {
  return { monto: new Decimal(monto), moneda };
}

/** Suma dos montos de la misma moneda. Para mezclar monedas, convertir antes. */
export function sumar(a: Dinero, b: Dinero): Dinero {
  if (a.moneda !== b.moneda) {
    throw new Error(`No se puede sumar ${a.moneda} con ${b.moneda}`);
  }
  return { monto: a.monto.plus(b.monto), moneda: a.moneda };
}

/**
 * Formato argentino: "$ 1.234.567,89" y "USD 24.310".
 * No pasa por `number`, así que no pierde precisión en montos grandes.
 */
export function formatearDinero(
  { monto, moneda }: Dinero,
  opciones: { decimales?: number } = {},
): string {
  if (!monto.isFinite()) {
    throw new RangeError(`Monto inválido: ${monto.toString()}`);
  }

  const { simbolo, decimales: porDefecto } = FORMATO[moneda];
  const decimales = opciones.decimales ?? porDefecto;
  const redondeado = monto.toDecimalPlaces(decimales, Decimal.ROUND_HALF_UP);

  const [entero = "0", fraccion] = redondeado
    .abs()
    .toFixed(decimales)
    .split(".");
  const conMiles = entero.replace(/\B(?=(\d{3})+$)/g, ".");
  const numero = fraccion ? `${conMiles},${fraccion}` : conMiles;

  // Un negativo que redondea a cero se muestra sin signo.
  const signo = redondeado.isNegative() && !redondeado.isZero() ? "-" : "";
  return `${signo}${simbolo} ${numero}`;
}
