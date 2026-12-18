import type Decimal from "decimal.js";
import { crearPlantilla, type Plantilla } from "@/domain/plantilla";
import type { GeneradorId } from "@/domain/puertos/generador-id";
import type {
  LectorCuentas,
  RepositorioPlantillas,
} from "@/domain/puertos/repositorios";

export interface DatosPlantilla {
  nombre: string;
  tipo: Plantilla["tipo"];
  cuentaId: string;
  categoriaId: string;
  montoSugerido?: Decimal;
}

/** Guarda un atajo. La moneda sale de la cuenta, como en la carga. */
export function guardarPlantilla(deps: {
  plantillas: RepositorioPlantillas;
  cuentas: LectorCuentas;
  generarId: GeneradorId;
}) {
  return async (datos: DatosPlantilla): Promise<Plantilla> => {
    const cuenta = (await deps.cuentas.listar()).find(
      (c) => c.id === datos.cuentaId,
    );
    if (!cuenta) throw new RangeError("Esa cuenta ya no existe.");
    const plantilla = crearPlantilla({
      ...datos,
      id: deps.generarId(),
      moneda: cuenta.saldo.moneda,
    });
    await deps.plantillas.crear(plantilla);
    return plantilla;
  };
}
