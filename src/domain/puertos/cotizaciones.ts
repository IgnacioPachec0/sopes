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
