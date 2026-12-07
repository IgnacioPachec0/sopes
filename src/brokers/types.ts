import type Decimal from "decimal.js";
import type { Dinero, Moneda } from "@/lib/money";

export interface Saldo {
  dinero: Dinero;
  /** Plazo de liquidación en días hábiles (0 = contado inmediato). */
  plazoDias: number;
}

export interface Posicion {
  ticker: string;
  descripcion: string;
  cantidad: Decimal;
  precio: Dinero;
  valuacion: Dinero;
}

export type TipoMovimiento =
  | "compra"
  | "venta"
  | "deposito"
  | "extraccion"
  | "renta"
  | "comision"
  | "otro";

export interface MovimientoBroker {
  /** Identificador en el broker, para no duplicar al sincronizar. */
  idExterno: string;
  /** Fecha calendario de Argentina, YYYY-MM-DD. */
  fecha: string;
  tipo: TipoMovimiento;
  descripcion: string;
  ticker?: string;
  cantidad?: Decimal;
  monto: Decimal;
  moneda: Moneda;
}

export interface RangoFechas {
  /** YYYY-MM-DD, inclusive. */
  desde: string;
  /** YYYY-MM-DD, inclusive. */
  hasta: string;
}

/**
 * Contrato de solo lectura que cumple cada broker. Los adaptadores manejan
 * credenciales: se usan únicamente del lado del servidor.
 */
export interface BrokerAdapter {
  readonly id: string;
  readonly nombre: string;
  validarCredenciales(): Promise<boolean>;
  obtenerSaldos(): Promise<Saldo[]>;
  obtenerPosiciones(): Promise<Posicion[]>;
  obtenerMovimientos(rango: RangoFechas): Promise<MovimientoBroker[]>;
}
