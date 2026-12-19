import { crearCuenta as validarCuenta, type Cuenta } from "@/domain/cuenta";
import type { GeneradorId } from "@/domain/puertos/generador-id";
import type { RepositorioCuentas } from "@/domain/puertos/repositorios";

export function crearCuenta(deps: {
  cuentas: RepositorioCuentas;
  generarId: GeneradorId;
}) {
  return async (datos: Omit<Cuenta, "id">): Promise<Cuenta> => {
    const cuenta = validarCuenta({ ...datos, id: deps.generarId() });
    await deps.cuentas.crear(cuenta);
    return cuenta;
  };
}

/**
 * Varias cuentas de una, como en la bienvenida. Valida todas antes de guardar
 * la primera: si una está mal, no se crea ninguna.
 */
export function crearCuentas(deps: {
  cuentas: RepositorioCuentas;
  generarId: GeneradorId;
}) {
  return async (lista: Omit<Cuenta, "id">[]): Promise<Cuenta[]> => {
    if (lista.length === 0) throw new RangeError("Elegí al menos una cuenta");
    const cuentas = lista.map((datos) =>
      validarCuenta({ ...datos, id: deps.generarId() }),
    );
    for (const cuenta of cuentas) await deps.cuentas.crear(cuenta);
    return cuentas;
  };
}
