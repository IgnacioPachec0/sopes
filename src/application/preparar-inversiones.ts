import type Decimal from "decimal.js";
import {
  type Cartera,
  distribucionPorClase,
  type PorClase,
  totalCarteraUsd,
} from "@/domain/cartera";
import type { Dinero } from "@/domain/dinero";
import {
  CotizacionNoDisponible,
  type ProveedorCotizaciones,
} from "@/domain/puertos/cotizaciones";
import type {
  ConexionBroker,
  LectorCarteras,
  RepositorioConexionesBroker,
} from "@/domain/puertos/repositorios";

export interface BrokerEnInversiones {
  conexion: ConexionBroker;
  /** Sin sincronizar todavía: no hay. */
  cartera?: Cartera;
  /** Sin MEP no se pueden sumar pesos con dólares. */
  total?: Dinero;
  distribucion?: PorClase[];
}

export interface DatosInversiones {
  mep?: Decimal;
  brokers: BrokerEnInversiones[];
}

/** Lo que muestra Inversiones: cada broker conectado con su cartera. */
export function prepararInversiones(deps: {
  conexiones: Pick<RepositorioConexionesBroker, "listar">;
  carteras: LectorCarteras;
  cotizaciones: ProveedorCotizaciones;
}) {
  return async (): Promise<DatosInversiones> => {
    const [conexiones, carteras, mep] = await Promise.all([
      deps.conexiones.listar(),
      deps.carteras.listar(),
      deps.cotizaciones.obtenerMep().catch((error: unknown) => {
        if (error instanceof CotizacionNoDisponible) return undefined;
        throw error;
      }),
    ]);
    return {
      mep,
      brokers: conexiones.map((conexion) => {
        const cartera = carteras.find((c) => c.broker === conexion.broker);
        const sincronizada = cartera?.actualizadaEn ? cartera : undefined;
        return {
          conexion,
          ...(sincronizada ? { cartera: sincronizada } : {}),
          ...(sincronizada && mep
            ? {
                total: totalCarteraUsd(sincronizada, mep),
                distribucion: distribucionPorClase(sincronizada, mep),
              }
            : {}),
        };
      }),
    };
  };
}
