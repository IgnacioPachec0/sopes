import {
  crearMovimiento,
  type DatosMovimiento,
  type Movimiento,
} from "@/domain/movimiento";
import {
  CotizacionNoDisponible,
  type ProveedorCotizaciones,
} from "@/domain/puertos/cotizaciones";
import type { GeneradorId } from "@/domain/puertos/generador-id";
import type { EscritorMovimientos } from "@/domain/puertos/repositorios";

export function registrarMovimiento(deps: {
  movimientos: EscritorMovimientos;
  cotizaciones: ProveedorCotizaciones;
  generarId: GeneradorId;
}) {
  // Que falte la cotización no puede impedir anotar un gasto.
  const mepSiHay = () =>
    deps.cotizaciones.obtenerMep().catch((error: unknown) => {
      if (error instanceof CotizacionNoDisponible) return undefined;
      throw error;
    });

  return async (datos: DatosMovimiento): Promise<Movimiento> => {
    const valido = crearMovimiento({ ...datos, id: deps.generarId() });
    const movimiento = { ...valido, cotizacionMep: await mepSiHay() };
    await deps.movimientos.guardar(movimiento);
    return movimiento;
  };
}
