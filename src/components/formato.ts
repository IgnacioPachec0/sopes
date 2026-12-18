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

/** "hace 4 min", "hace 2 h", "hace 3 días": cuándo se actualizó un dato. */
export function haceCuanto(instante: string, ahora: number): string {
  const minutos = Math.max(
    0,
    Math.floor((ahora - new Date(instante).getTime()) / 60_000),
  );
  if (minutos < 1) return "recién";
  if (minutos < 60) return `hace ${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `hace ${horas} h`;
  const dias = Math.floor(horas / 24);
  return dias === 1 ? "hace 1 día" : `hace ${dias} días`;
}
