import { type Dinero, formatearDinero } from "@/domain/dinero";

/**
 * Para listas y resúmenes: sin centavos cuando no hay ("$ 3.250.000"),
 * con centavos cuando sí ("$ 1.500,50"). Los dólares, siempre redondos.
 * `redondo` es para equivalentes al MEP, que son aproximados.
 */
export function formatearCorto(
  d: Dinero,
  { redondo = false }: { redondo?: boolean } = {},
): string {
  const conCentavos = !redondo && d.moneda === "ARS" && !d.monto.isInteger();
  return formatearDinero(d, { decimales: conCentavos ? 2 : 0 });
}
