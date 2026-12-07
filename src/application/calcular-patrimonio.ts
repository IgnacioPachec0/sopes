import type { Dinero } from "@/domain/dinero";
import { patrimonioEnUsd } from "@/domain/patrimonio";
import type { ProveedorCotizaciones } from "@/domain/puertos/cotizaciones";
import type { RepositorioCuentas } from "@/domain/puertos/repositorios";

// TODO: sumar las posiciones de los brokers cuando exista la sincronización.
export function calcularPatrimonio(deps: {
  cuentas: RepositorioCuentas;
  cotizaciones: ProveedorCotizaciones;
}) {
  return async (): Promise<Dinero> => {
    const [cuentas, mep] = await Promise.all([
      deps.cuentas.listar(),
      deps.cotizaciones.obtenerMep(),
    ]);
    return patrimonioEnUsd(
      cuentas.map((cuenta) => cuenta.saldo),
      mep,
    );
  };
}
