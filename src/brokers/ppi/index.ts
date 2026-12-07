import type {
  BrokerAdapter,
  MovimientoBroker,
  Posicion,
  Saldo,
} from "@/brokers/types";

/**
 * Adaptador de PPI (Portfolio Personal Inversiones).
 *
 * TODO: implementar contra la API de PPI. La configuración sale de
 * PPI_API_BASE_URL, PPI_PUBLIC_KEY y PPI_PRIVATE_KEY, siempre del lado del
 * servidor y nunca escrita en el código.
 */
export class PpiAdapter implements BrokerAdapter {
  readonly id = "ppi";
  readonly nombre = "PPI";

  async validarCredenciales(): Promise<boolean> {
    throw new Error("TODO: PPI validarCredenciales");
  }

  async obtenerSaldos(): Promise<Saldo[]> {
    throw new Error("TODO: PPI obtenerSaldos");
  }

  async obtenerPosiciones(): Promise<Posicion[]> {
    throw new Error("TODO: PPI obtenerPosiciones");
  }

  async obtenerMovimientos(): Promise<MovimientoBroker[]> {
    throw new Error("TODO: PPI obtenerMovimientos");
  }
}
