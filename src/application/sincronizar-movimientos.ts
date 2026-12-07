import type { LectorMovimientos, RangoFechas } from "@/domain/puertos/broker";
import type { RepositorioMovimientosBroker } from "@/domain/puertos/repositorios";

/** Se puede reintentar sin riesgo: el repositorio guarda de forma idempotente. */
export function sincronizarMovimientos(deps: {
  broker: LectorMovimientos & { readonly id: string };
  movimientos: RepositorioMovimientosBroker;
}) {
  return async (rango: RangoFechas): Promise<number> => {
    const nuevos = await deps.broker.obtenerMovimientos(rango);
    await deps.movimientos.guardarTodos(deps.broker.id, nuevos);
    return nuevos.length;
  };
}
