import Decimal from "decimal.js";
import { dinero } from "@/domain/dinero";
import type {
  BrokerAdapter,
  MovimientoBroker,
  RangoFechas,
} from "@/domain/puertos/broker";

const movimiento = (idExterno: string, fecha: string): MovimientoBroker => ({
  idExterno,
  fecha,
  tipo: "deposito",
  descripcion: "Depósito",
  monto: new Decimal(1000),
  moneda: "ARS",
});

/** Broker de referencia para los tests. */
export class BrokerEnMemoria implements BrokerAdapter {
  readonly id: string = "en-memoria";
  readonly nombre = "En memoria";

  async validarCredenciales() {
    return true;
  }

  async obtenerSaldos() {
    return [{ dinero: dinero(1000, "ARS"), plazoDias: 0 }];
  }

  async obtenerPosiciones() {
    return [
      {
        ticker: "AL30",
        descripcion: "Bono AL30",
        cantidad: new Decimal(10),
        precio: dinero(1, "USD"),
        valuacion: dinero(10, "USD"),
      },
    ];
  }

  async obtenerMovimientos({ desde, hasta }: RangoFechas) {
    return [
      movimiento("1", "2026-11-30"),
      movimiento("2", "2026-12-07"),
    ].filter(({ fecha }) => fecha >= desde && fecha <= hasta);
  }
}
