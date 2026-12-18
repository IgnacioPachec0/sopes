export type Tecla =
  "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "," | "borrar";

const MAX_ENTEROS = 12;

/**
 * Lo que queda escrito después de tocar una tecla, como "1234,5".
 * Acepta hasta 2 decimales y no deja ceros de más a la izquierda.
 */
export function teclear(actual: string, tecla: Tecla): string {
  if (tecla === "borrar") return actual.slice(0, -1);

  const [entero = "", decimales] = actual.split(",");
  if (tecla === ",") {
    if (decimales !== undefined) return actual;
    return `${entero || "0"},`;
  }
  if (decimales !== undefined) {
    return decimales.length < 2 ? actual + tecla : actual;
  }
  if (entero === "0") return tecla;
  return entero.length < MAX_ENTEROS ? actual + tecla : actual;
}

/** Cómo se ve lo tecleado: "1234,5" → "1.234,5"; vacío → "0". */
export function mostrar(actual: string): string {
  const [entero = "", decimales] = actual.split(",");
  const conMiles = (entero || "0").replace(/\B(?=(\d{3})+$)/g, ".");
  return decimales === undefined ? conMiles : `${conMiles},${decimales}`;
}
