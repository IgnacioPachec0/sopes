import { crearMovimiento, type Movimiento } from "@/domain/movimiento";
import type { GeneradorId } from "@/domain/puertos/generador-id";
import type { RepositorioMovimientos } from "@/domain/puertos/repositorios";

export function registrarMovimiento(deps: {
  movimientos: RepositorioMovimientos;
  generarId: GeneradorId;
}) {
  return async (datos: Omit<Movimiento, "id">): Promise<Movimiento> => {
    const movimiento = crearMovimiento({ ...datos, id: deps.generarId() });
    await deps.movimientos.guardar(movimiento);
    return movimiento;
  };
}
