import type Decimal from "decimal.js";
import {
  agruparCuentas,
  type Cuenta,
  type GrupoCuentas,
} from "@/domain/cuenta";
import type { Dinero } from "@/domain/dinero";
import { patrimonioEnUsd } from "@/domain/patrimonio";
import {
  CotizacionNoDisponible,
  type ProveedorCotizaciones,
} from "@/domain/puertos/cotizaciones";
import type { LectorCuentas } from "@/domain/puertos/repositorios";

export interface ResumenCuentas extends Record<GrupoCuentas, Cuenta[]> {
  /** Aparte y al final: ya no se usan, pero su historia queda. */
  archivadas: Cuenta[];
  /** La liquidez diaria en USD al MEP. Falta si no hay cotización. */
  totalLiquido?: Dinero;
  /** Para mostrar cada saldo en la otra moneda. */
  mep?: Decimal;
}

/** Lo que muestra la pantalla Cuentas: cada cuenta y el total líquido. */
export function listarCuentas(deps: {
  cuentas: LectorCuentas;
  cotizaciones: ProveedorCotizaciones;
}) {
  return async (): Promise<ResumenCuentas> => {
    const [cuentas, mep] = await Promise.all([
      deps.cuentas.listar(),
      deps.cotizaciones.obtenerMep().catch((error: unknown) => {
        if (error instanceof CotizacionNoDisponible) return undefined;
        throw error;
      }),
    ]);
    const grupos = agruparCuentas(cuentas.filter((c) => !c.archivada));
    const totalLiquido = mep
      ? patrimonioEnUsd(
          grupos.liquidez.map((c) => c.saldo),
          mep,
        )
      : undefined;
    return {
      ...grupos,
      archivadas: cuentas.filter((c) => c.archivada),
      totalLiquido,
      mep,
    };
  };
}
