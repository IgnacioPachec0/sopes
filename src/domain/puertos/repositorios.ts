import type { Categoria } from "@/domain/categoria";
import type { Cuenta } from "@/domain/cuenta";
import type { Movimiento } from "@/domain/movimiento";
import type { MovimientoBroker, RangoFechas } from "@/domain/puertos/broker";

// Los repositorios ya están limitados al usuario de la sesión.

export interface LectorCuentas {
  /** Cada cuenta con su saldo actual. */
  listar(): Promise<Cuenta[]>;
}

export interface RepositorioCuentas extends LectorCuentas {
  /** Da de alta una cuenta cuyo saldo inicial es `cuenta.saldo`. */
  crear(cuenta: Cuenta): Promise<void>;
}

export interface LectorCategorias {
  /** Ordenadas por nombre. */
  listar(): Promise<Categoria[]>;
}

export interface EscritorMovimientos {
  /** Idempotente por `id`: se puede reintentar sin duplicar. */
  guardar(movimiento: Movimiento): Promise<void>;
  /** Para "Deshacer". No falla si ya no existe. */
  borrar(id: string): Promise<void>;
}

export interface RepositorioMovimientos extends EscritorMovimientos {
  /** Del más nuevo al más viejo. */
  listar(rango: RangoFechas): Promise<Movimiento[]>;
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
