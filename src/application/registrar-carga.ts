import type Decimal from "decimal.js";
import type { Cuenta } from "@/domain/cuenta";
import type { DatosMovimiento, Movimiento } from "@/domain/movimiento";
import type { LectorCuentas } from "@/domain/puertos/repositorios";

interface Comunes {
  cuentaId: string;
  /** En la moneda de `cuentaId`. */
  monto: Decimal;
  fecha: string;
  nota?: string;
}

export type DatosCarga =
  | (Comunes & { tipo: "gasto" | "ingreso"; categoriaId: string })
  | (Comunes & {
      tipo: "transferencia";
      cuentaDestinoId: string;
      /** Lo que llega, en la moneda del destino. Si es la misma, se ignora. */
      montoDestino?: Decimal;
    });

/**
 * Pasa lo que eligió el usuario a un movimiento. La moneda sale siempre de
 * la cuenta, así un movimiento nunca queda en otra moneda.
 */
export function armarMovimiento(
  cuentas: Cuenta[],
  datos: DatosCarga,
): DatosMovimiento {
  const monedaDe = (id: string) => {
    const cuenta = cuentas.find((c) => c.id === id);
    if (!cuenta) throw new RangeError("Esa cuenta ya no existe.");
    if (cuenta.archivada) {
      throw new RangeError(
        `${cuenta.nombre} está archivada. Desarchivala en Cuentas para usarla.`,
      );
    }
    return cuenta.saldo.moneda;
  };
  const { cuentaId, monto, fecha, nota = "" } = datos;
  const dinero = { monto, moneda: monedaDe(cuentaId) };

  if (datos.tipo !== "transferencia") {
    return {
      tipo: datos.tipo,
      cuentaId,
      categoriaId: datos.categoriaId,
      dinero,
      fecha,
      nota,
    };
  }

  const monedaDestino = monedaDe(datos.cuentaDestinoId);
  const mismaMoneda = monedaDestino === dinero.moneda;
  if (!mismaMoneda && !datos.montoDestino) {
    throw new RangeError("Falta cuánto llegó a la otra cuenta.");
  }
  return {
    tipo: "transferencia",
    cuentaId,
    cuentaDestinoId: datos.cuentaDestinoId,
    dinero,
    dineroDestino: {
      monto: mismaMoneda ? monto : datos.montoDestino!,
      moneda: monedaDestino,
    },
    fecha,
    nota,
  };
}

/** La carga rápida: el usuario dice cuánto, de qué cuenta y en qué. */
export function registrarCarga(deps: {
  cuentas: LectorCuentas;
  registrarMovimiento: (
    datos: DatosMovimiento,
    id?: string,
  ) => Promise<Movimiento>;
}) {
  /** `id`: el que armó el navegador, para que reintentar no duplique. */
  return async (datos: DatosCarga, id?: string): Promise<Movimiento> =>
    deps.registrarMovimiento(
      armarMovimiento(await deps.cuentas.listar(), datos),
      id,
    );
}
