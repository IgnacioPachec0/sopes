import type Decimal from "decimal.js";
import type { Moneda } from "@/domain/dinero";

export const MAX_NOMBRE_PLANTILLA = 40;

/**
 * Un atajo para cargar de un toque lo que se repite: el café, la nafta, el
 * sueldo. Guarda qué se carga, no cuándo.
 */
export interface Plantilla {
  id: string;
  nombre: string;
  tipo: "gasto" | "ingreso";
  cuentaId: string;
  /** La de la cuenta: el monto sugerido está en esta moneda. */
  moneda: Moneda;
  categoriaId: string;
  /** Sin monto, el atajo completa todo y el monto se escribe cada vez. */
  montoSugerido?: Decimal;
}

export function crearPlantilla(datos: Plantilla): Plantilla {
  const nombre = datos.nombre.trim();
  if (!nombre) throw new RangeError("Poné un nombre para el atajo.");
  if (nombre.length > MAX_NOMBRE_PLANTILLA) {
    throw new RangeError(
      `El nombre puede tener hasta ${MAX_NOMBRE_PLANTILLA} letras.`,
    );
  }
  const { montoSugerido } = datos;
  if (
    montoSugerido &&
    (!montoSugerido.greaterThan(0) || montoSugerido.decimalPlaces() > 2)
  ) {
    throw new RangeError(
      "El monto tiene que ser mayor a cero, con hasta 2 decimales.",
    );
  }
  return { ...datos, nombre };
}
