import type { Cuenta } from "@/domain/cuenta";
import type { Movimiento } from "@/domain/movimiento";
import type { MovimientoBroker } from "@/domain/puertos/broker";

export interface RepositorioCuentas {
  listar(): Promise<Cuenta[]>;
}

export interface RepositorioMovimientos {
  guardar(movimiento: Movimiento): Promise<void>;
}

export interface RepositorioMovimientosBroker {
  /**
   * Idempotente: identifica cada movimiento por (brokerId, idExterno), así que
   * repetir la llamada no duplica nada.
   */
  guardarTodos(
    brokerId: string,
    movimientos: MovimientoBroker[],
  ): Promise<void>;
}
