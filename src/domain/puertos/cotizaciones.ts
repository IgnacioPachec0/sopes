import type Decimal from "decimal.js";

export class CotizacionNoDisponible extends Error {
  override name = "CotizacionNoDisponible";

  constructor() {
    super("Todavía no hay una cotización del dólar MEP");
  }
}

/** Toda implementación tiene que pasar `contratoCotizaciones`. */
export interface ProveedorCotizaciones {
  /** Pesos por dólar MEP, a la venta. Lanza `CotizacionNoDisponible` si no hay. */
  obtenerMep(): Promise<Decimal>;
}

export interface CotizacionMep {
  /** Pesos por dólar MEP, a la venta. */
  venta: Decimal;
  /** Cuándo se tomó en el mercado. */
  fechaHora: Date;
}

/** Para mostrar de cuándo es el MEP. Separado: no todos lo necesitan. */
export interface LectorUltimaMep {
  /** Lanza `CotizacionNoDisponible` si no hay. */
  ultimaMep(): Promise<CotizacionMep>;
}
