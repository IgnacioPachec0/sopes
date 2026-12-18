import Decimal from "decimal.js";
import { carterasAlCierre, totalCarteraUsd } from "@/domain/cartera";
import type { Categoria } from "@/domain/categoria";
import { agruparCuentas, type Cuenta } from "@/domain/cuenta";
import { type Dinero, sumar } from "@/domain/dinero";
import { patrimonioPorMes } from "@/domain/evolucion";
import { moverMes, rangoDelMes } from "@/domain/fecha";
import type { Movimiento } from "@/domain/movimiento";
import { patrimonioEnUsd } from "@/domain/patrimonio";
import {
  type Avance,
  avance,
  gastadoPorCategoria,
  presupuestosVigentes,
} from "@/domain/presupuesto";
import {
  CotizacionNoDisponible,
  type ProveedorCotizaciones,
} from "@/domain/puertos/cotizaciones";
import type {
  LectorCarteras,
  LectorCategorias,
  LectorCuentas,
  RepositorioMovimientos,
  RepositorioPresupuestos,
} from "@/domain/puertos/repositorios";

export const MESES_EN_GRAFICO = 6;

export interface DatosInicio {
  cuentas: Cuenta[];
  categorias: Categoria[];
  /** Los de este mes, del más nuevo al más viejo. */
  movimientosDelMes: Movimiento[];
  mep?: Decimal;
  /** Los topes que rigen este mes, de los más apretados a los más holgados. */
  presupuestos: PresupuestoDelMes[];
  /** Lo gastado el mes pasado por categoría, en USD: para sugerir topes. */
  gastadoMesPasado: Map<string, Decimal>;
  /** Sin MEP no se puede sumar pesos con dólares: falta todo esto. */
  patrimonio?: {
    total: Dinero;
    liquido: Dinero;
    invertido: Dinero;
    /** Los últimos meses, del más viejo a este. */
    evolucion: { mes: string; total: Dinero }[];
  };
}

export interface PresupuestoDelMes extends Avance {
  categoriaId: string;
  tope: Decimal;
  gastado: Decimal;
}

/** Todo lo que muestra el Inicio. `hoy` es la fecha de Argentina. */
export function prepararInicio(deps: {
  cuentas: LectorCuentas;
  categorias: LectorCategorias;
  movimientos: RepositorioMovimientos;
  presupuestos: RepositorioPresupuestos;
  cotizaciones: ProveedorCotizaciones;
  carteras: LectorCarteras;
}) {
  return async (hoy: string): Promise<DatosInicio> => {
    const esteMes = hoy.slice(0, 7);
    const meses = Array.from({ length: MESES_EN_GRAFICO }, (_, i) =>
      moverMes(esteMes, i - MESES_EN_GRAFICO + 1),
    );
    // Para reconstruir los cierres hacen falta los movimientos desde el
    // primer cierre del gráfico en adelante.
    const desde = rangoDelMes(meses[0]!).hasta;
    const [cuentas, categorias, movimientos, topes, mep, carteras, fotos] =
      await Promise.all([
        deps.cuentas.listar(),
        deps.categorias.listar(),
        deps.movimientos.listar({ desde, hasta: hoy }),
        deps.presupuestos.listarHasta(esteMes),
        deps.cotizaciones.obtenerMep().catch((error: unknown) => {
          if (error instanceof CotizacionNoDisponible) return undefined;
          throw error;
        }),
        deps.carteras.listar(),
        deps.carteras.fotos(rangoDelMes(meses[0]!).desde),
      ]);
    const movimientosDelMes = movimientos.filter((m) =>
      m.fecha.startsWith(esteMes),
    );
    const gastado = gastadoPorCategoria(movimientosDelMes, mep);
    const presupuestos = presupuestosVigentes(topes, esteMes)
      .map((p) => {
        const enLaCategoria = gastado.get(p.categoriaId) ?? new Decimal(0);
        return {
          categoriaId: p.categoriaId,
          tope: p.montoUsd,
          gastado: enLaCategoria,
          ...avance(p.montoUsd, enLaCategoria),
        };
      })
      .sort((a, b) => b.proporcion.comparedTo(a.proporcion));
    const mesPasado = moverMes(esteMes, -1);
    const gastadoMesPasado = gastadoPorCategoria(
      movimientos.filter((m) => m.fecha.startsWith(mesPasado)),
      mep,
    );
    const base = {
      cuentas,
      categorias,
      movimientosDelMes,
      presupuestos,
      gastadoMesPasado,
    };
    if (!mep) return base;

    const { liquidez, broker } = agruparCuentas(cuentas);
    const enUsd = (lista: Cuenta[]) =>
      patrimonioEnUsd(
        lista.map((c) => c.saldo),
        mep,
      );
    // Los brokers sincronizados (PPI) se suman a lo invertido: hoy, con la
    // cartera actual; en los meses pasados, con la última foto de cada mes.
    const sincronizado = carteras
      .filter((c) => c.actualizadaEn)
      .map((c) => totalCarteraUsd(c, mep))
      .reduce(sumar, enUsd([]));
    const evolucion = patrimonioPorMes(cuentas, movimientos, meses, mep).map(
      (punto, i) => ({
        ...punto,
        total: sumar(
          punto.total,
          i === meses.length - 1
            ? sincronizado
            : patrimonioEnUsd(
                carterasAlCierre(fotos, rangoDelMes(punto.mes)),
                mep,
              ),
        ),
      }),
    );
    return {
      ...base,
      mep,
      patrimonio: {
        total: sumar(enUsd(cuentas), sincronizado),
        liquido: enUsd(liquidez),
        invertido: sumar(enUsd(broker), sincronizado),
        evolucion,
      },
    };
  };
}
