import type {
  BrokerAdapter,
  MovimientoBroker,
  Posicion,
  Saldo,
} from "@/domain/puertos/broker";

/**
 * Adaptador de PPI (Portfolio Personal Inversiones).
 *
 * TODO: implementar contra la API de PPI, recibiendo la configuración por
 * constructor. Mientras no pase `contratoBroker`, no se registra en container.ts.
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
