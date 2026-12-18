import type Decimal from "decimal.js";
import type { Categoria } from "@/domain/categoria";
import { agruparCuentas, type Cuenta } from "@/domain/cuenta";
import type { Dinero } from "@/domain/dinero";
import { patrimonioPorMes } from "@/domain/evolucion";
import { moverMes, rangoDelMes } from "@/domain/fecha";
import type { Movimiento } from "@/domain/movimiento";
import { patrimonioEnUsd } from "@/domain/patrimonio";
import {
  CotizacionNoDisponible,
  type ProveedorCotizaciones,
} from "@/domain/puertos/cotizaciones";
import type {
  LectorCategorias,
  LectorCuentas,
  RepositorioMovimientos,
} from "@/domain/puertos/repositorios";

export const MESES_EN_GRAFICO = 6;

export interface DatosInicio {
  cuentas: Cuenta[];
  categorias: Categoria[];
  /** Los de este mes, del más nuevo al más viejo. */
  movimientosDelMes: Movimiento[];
  mep?: Decimal;
  /** Sin MEP no se puede sumar pesos con dólares: falta todo esto. */
  patrimonio?: {
    total: Dinero;
    liquido: Dinero;
    invertido: Dinero;
    /** Los últimos meses, del más viejo a este. */
    evolucion: { mes: string; total: Dinero }[];
  };
}

/** Todo lo que muestra el Inicio. `hoy` es la fecha de Argentina. */
export function prepararInicio(deps: {
  cuentas: LectorCuentas;
  categorias: LectorCategorias;
  movimientos: RepositorioMovimientos;
  cotizaciones: ProveedorCotizaciones;
}) {
  return async (hoy: string): Promise<DatosInicio> => {
    const esteMes = hoy.slice(0, 7);
    const meses = Array.from({ length: MESES_EN_GRAFICO }, (_, i) =>
      moverMes(esteMes, i - MESES_EN_GRAFICO + 1),
    );
    // Para reconstruir los cierres hacen falta los movimientos desde el
    // primer cierre del gráfico en adelante.
    const desde = rangoDelMes(meses[0]!).hasta;
    const [cuentas, categorias, movimientos, mep] = await Promise.all([
      deps.cuentas.listar(),
      deps.categorias.listar(),
      deps.movimientos.listar({ desde, hasta: hoy }),
      deps.cotizaciones.obtenerMep().catch((error: unknown) => {
        if (error instanceof CotizacionNoDisponible) return undefined;
        throw error;
      }),
    ]);
    const movimientosDelMes = movimientos.filter((m) =>
      m.fecha.startsWith(esteMes),
    );
    if (!mep) return { cuentas, categorias, movimientosDelMes };

    const { liquidez, broker } = agruparCuentas(cuentas);
    const enUsd = (lista: Cuenta[]) =>
      patrimonioEnUsd(
        lista.map((c) => c.saldo),
        mep,
      );
    return {
      cuentas,
      categorias,
      movimientosDelMes,
      mep,
      patrimonio: {
        total: enUsd(cuentas),
        liquido: enUsd(liquidez),
        invertido: enUsd(broker),
        evolucion: patrimonioPorMes(cuentas, movimientos, meses, mep),
      },
    };
  };
}
