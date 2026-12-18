import type Decimal from "decimal.js";
import type { Categoria } from "@/domain/categoria";
import type { Cuenta } from "@/domain/cuenta";
import {
  CotizacionNoDisponible,
  type ProveedorCotizaciones,
} from "@/domain/puertos/cotizaciones";
import type {
  LectorCategorias,
  LectorCuentas,
} from "@/domain/puertos/repositorios";

export interface DatosDeCarga {
  cuentas: Cuenta[];
  categorias: Categoria[];
  /** Para mostrar el equivalente en la otra moneda. Falta si no hay cotización. */
  mep?: Decimal;
}

/** Lo que necesita el sheet de carga rápida para abrirse. */
export function prepararCarga(deps: {
  cuentas: LectorCuentas;
  categorias: LectorCategorias;
  cotizaciones: ProveedorCotizaciones;
}) {
  return async (): Promise<DatosDeCarga> => {
    const [cuentas, categorias, mep] = await Promise.all([
      deps.cuentas.listar(),
      deps.categorias.listar(),
      deps.cotizaciones.obtenerMep().catch((error: unknown) => {
        if (error instanceof CotizacionNoDisponible) return undefined;
        throw error;
      }),
    ]);
    return { cuentas, categorias, mep };
  };
}
