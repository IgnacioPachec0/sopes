import type Decimal from "decimal.js";
import type { Categoria } from "@/domain/categoria";
import type { Cuenta } from "@/domain/cuenta";
import type { Plantilla } from "@/domain/plantilla";
import {
  CotizacionNoDisponible,
  type ProveedorCotizaciones,
} from "@/domain/puertos/cotizaciones";
import type {
  LectorCategorias,
  LectorCuentas,
  RepositorioPlantillas,
} from "@/domain/puertos/repositorios";

export interface DatosDeCarga {
  cuentas: Cuenta[];
  categorias: Categoria[];
  /** Los atajos de un toque, arriba del formulario. */
  plantillas: Plantilla[];
  /** Para mostrar el equivalente en la otra moneda. Falta si no hay cotización. */
  mep?: Decimal;
}

/** Lo que necesita el sheet de carga rápida para abrirse. */
export function prepararCarga(deps: {
  cuentas: LectorCuentas;
  categorias: LectorCategorias;
  plantillas: RepositorioPlantillas;
  cotizaciones: ProveedorCotizaciones;
}) {
  return async (): Promise<DatosDeCarga> => {
    const [cuentas, categorias, plantillas, mep] = await Promise.all([
      deps.cuentas.listar(),
      deps.categorias.listar(),
      deps.plantillas.listar(),
      deps.cotizaciones.obtenerMep().catch((error: unknown) => {
        if (error instanceof CotizacionNoDisponible) return undefined;
        throw error;
      }),
    ]);
    // Las archivadas no se ofrecen para cargar, ni sus atajos.
    const activas = cuentas.filter((c) => !c.archivada);
    const ids = new Set(activas.map((c) => c.id));
    return {
      cuentas: activas,
      categorias,
      plantillas: plantillas.filter((p) => ids.has(p.cuentaId)),
      mep,
    };
  };
}
