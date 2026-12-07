import type Decimal from "decimal.js";

export interface ProveedorCotizaciones {
  /** Pesos por dólar MEP. */
  obtenerMep(): Promise<Decimal>;
}
