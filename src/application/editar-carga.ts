import {
  type DatosCarga,
  armarMovimiento,
} from "@/application/registrar-carga";
import { crearMovimiento, type Movimiento } from "@/domain/movimiento";
import {
  CotizacionNoDisponible,
  type ProveedorCotizaciones,
} from "@/domain/puertos/cotizaciones";
import type {
  LectorCuentas,
  RepositorioMovimientos,
} from "@/domain/puertos/repositorios";

/**
 * Reemplaza un movimiento con lo que quedó en el formulario, con las mismas
 * reglas que al cargarlo. Conserva el dólar MEP con el que se anotó: corregir
 * la categoría o el monto no cambia cuánto valía el dólar ese día.
 */
export function editarCarga(deps: {
  cuentas: LectorCuentas;
  movimientos: RepositorioMovimientos;
  cotizaciones: ProveedorCotizaciones;
}) {
  return async (id: string, datos: DatosCarga): Promise<Movimiento> => {
    const [cuentas, original] = await Promise.all([
      deps.cuentas.listar(),
      deps.movimientos.buscar(id),
    ]);
    if (!original) throw new RangeError("Ese movimiento ya no existe.");
    const valido = crearMovimiento({ ...armarMovimiento(cuentas, datos), id });
    const cotizacionMep =
      original.cotizacionMep ??
      (await deps.cotizaciones.obtenerMep().catch((error: unknown) => {
        if (error instanceof CotizacionNoDisponible) return undefined;
        throw error;
      }));
    const movimiento = { ...valido, cotizacionMep };
    await deps.movimientos.guardar(movimiento);
    return movimiento;
  };
}
