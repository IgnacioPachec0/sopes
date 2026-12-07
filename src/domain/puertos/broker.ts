import type Decimal from "decimal.js";
import type { Dinero, Moneda } from "@/domain/dinero";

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

export interface ValidadorCredenciales {
  /** `false` si el broker rechaza las credenciales; lanza si no hay conexión. */
  validarCredenciales(): Promise<boolean>;
}

export interface LectorSaldos {
  obtenerSaldos(): Promise<Saldo[]>;
}

export interface LectorPosiciones {
  obtenerPosiciones(): Promise<Posicion[]>;
}

export interface LectorMovimientos {
  /** Solo movimientos dentro del rango, con `idExterno` único y estable. */
  obtenerMovimientos(rango: RangoFechas): Promise<MovimientoBroker[]>;
}

/**
 * Broker completo, de solo lectura. Un caso de uso debe pedir la interfaz más
 * chica que le alcance. Todo adaptador tiene que pasar `contratoBroker`.
 */
export interface BrokerAdapter
  extends
    ValidadorCredenciales,
    LectorSaldos,
    LectorPosiciones,
    LectorMovimientos {
  readonly id: string;
  readonly nombre: string;
}
