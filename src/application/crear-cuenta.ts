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
