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

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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

  /**
   * `id`: el que armó el navegador para una carga nueva. Guardar es
   * idempotente por id, así reintentar (por ejemplo, la cola sin señal) nunca
   * duplica. Sin id, lo genera la app.
   */
  return async (datos: DatosMovimiento, id?: string): Promise<Movimiento> => {
    if (id !== undefined && !UUID.test(id)) {
      throw new RangeError("El id del movimiento no es válido");
    }
    const valido = crearMovimiento({ ...datos, id: id ?? deps.generarId() });
    const movimiento = { ...valido, cotizacionMep: await mepSiHay() };
    await deps.movimientos.guardar(movimiento);
    return movimiento;
  };
}
