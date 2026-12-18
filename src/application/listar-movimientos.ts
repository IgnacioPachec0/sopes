import type Decimal from "decimal.js";
import type { Categoria } from "@/domain/categoria";
import type { Cuenta } from "@/domain/cuenta";
import { rangoDelMes } from "@/domain/fecha";
import type { Movimiento } from "@/domain/movimiento";
import {
  CotizacionNoDisponible,
  type ProveedorCotizaciones,
} from "@/domain/puertos/cotizaciones";
import type {
  LectorCategorias,
  LectorCuentas,
  RepositorioMovimientos,
} from "@/domain/puertos/repositorios";

export interface MovimientosDelMes {
  /** Del más nuevo al más viejo. */
  movimientos: Movimiento[];
  /** Para mostrar el nombre de cada cuenta y categoría. */
  cuentas: Cuenta[];
  categorias: Categoria[];
  /** El MEP de hoy, para los movimientos que no guardaron el suyo. */
  mep?: Decimal;
}

/** Los movimientos de un mes (YYYY-MM), con lo necesario para mostrarlos. */
export function listarMovimientos(deps: {
  movimientos: RepositorioMovimientos;
  cuentas: LectorCuentas;
  categorias: LectorCategorias;
  cotizaciones: ProveedorCotizaciones;
}) {
  return async (mes: string): Promise<MovimientosDelMes> => {
    const [movimientos, cuentas, categorias, mep] = await Promise.all([
      deps.movimientos.listar(rangoDelMes(mes)),
      deps.cuentas.listar(),
      deps.categorias.listar(),
      deps.cotizaciones.obtenerMep().catch((error: unknown) => {
        if (error instanceof CotizacionNoDisponible) return undefined;
        throw error;
      }),
    ]);
    return { movimientos, cuentas, categorias, mep };
  };
}
