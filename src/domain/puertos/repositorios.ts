import type { Categoria } from "@/domain/categoria";
import type { Cuenta } from "@/domain/cuenta";
import type { Movimiento } from "@/domain/movimiento";
import type { Plantilla } from "@/domain/plantilla";
import type { Presupuesto } from "@/domain/presupuesto";
import type {
  Credenciales,
  MovimientoBroker,
  RangoFechas,
} from "@/domain/puertos/broker";

// Los repositorios ya están limitados al usuario de la sesión.

export interface LectorCuentas {
  /** Cada cuenta con su saldo actual, también las archivadas. */
  listar(): Promise<Cuenta[]>;
}

export interface RepositorioCuentas extends LectorCuentas {
  /** Da de alta una cuenta cuyo saldo inicial es `cuenta.saldo`. */
  crear(cuenta: Cuenta): Promise<void>;
  /** Archiva o desarchiva. No falla si ya estaba así. */
  archivar(id: string, archivada: boolean): Promise<void>;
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
  /** El movimiento con ese id, o undefined si no existe (o no es tuyo). */
  buscar(id: string): Promise<Movimiento | undefined>;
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

export interface ConexionBroker {
  broker: string;
  /** "rechazada" si una sincronización vio que el broker ya no las acepta. */
  estado: "activa" | "rechazada";
  /** Instante ISO. */
  conectadaEn: string;
}

export interface RepositorioConexionesBroker {
  listar(): Promise<ConexionBroker[]>;
  /**
   * Guarda las claves cifradas, o las reemplaza si ya estaban. No hay forma
   * de volver a leerlas desde la app: solo las descifran los workers.
   */
  guardar(broker: string, credenciales: Credenciales): Promise<void>;
  /** Borra la conexión y sus claves. No falla si no estaba. */
  desconectar(broker: string): Promise<void>;
}

export interface RepositorioPresupuestos {
  /** Todos los fijados hasta `mes` (YYYY-MM) inclusive. */
  listarHasta(mes: string): Promise<Presupuesto[]>;
  /** Crea o reemplaza el tope de esa categoría para ese mes. */
  fijar(presupuesto: Presupuesto): Promise<void>;
  /** Deja la categoría sin tope. No falla si no tenía. */
  quitar(categoriaId: string): Promise<void>;
}

export interface RepositorioPlantillas {
  /** Ordenadas por nombre. */
  listar(): Promise<Plantilla[]>;
  /** Falla con NombreRepetido si ya hay un atajo con ese nombre. */
  crear(plantilla: Plantilla): Promise<void>;
  /** No falla si ya no existe. */
  borrar(id: string): Promise<void>;
}

export class NombreRepetido extends Error {
  constructor() {
    super("Ya tenés un atajo con ese nombre.");
    this.name = "NombreRepetido";
  }
}
