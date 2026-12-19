import {
  type EstadoCarga,
  guardarMovimiento,
} from "@/app/(app)/movimientos/acciones";
import {
  type CargaPendiente,
  cola,
  type Resultado,
} from "@/components/movimientos/cola";

/** Lo que dice la carga sobre sí misma, para el aviso de "guardado". */
type Tipo = NonNullable<EstadoCarga["guardado"]>["tipo"];

/**
 * Guarda una carga nueva pasando por la cola: primero queda en el celular y
 * después se manda. Sin señal no se espera al servidor: se avisa que quedó
 * guardada y la manda `enviarPendientes` cuando vuelva la red.
 */
export async function guardarNueva(
  form: FormData,
  sinSenal: boolean,
): Promise<EstadoCarga> {
  const id = String(form.get("idNuevo"));
  cola.encolar({
    id,
    campos: [...form.entries()].map(([k, v]) => [k, String(v)]),
    cargadaEn: new Date().toISOString(),
  });
  if (sinSenal) {
    const tipo = String(form.get("tipo")) as Tipo;
    return { guardado: { id, tipo, editado: false, enCola: true } };
  }
  const resultado = await guardarMovimiento({}, form);
  // Guardada o rechazada por el servidor: ya no hace falta reintentarla.
  if (resultado.guardado || resultado.error) cola.quitar(id);
  return resultado;
}

/** Manda una carga de la cola. Si no hay red, la promesa falla o espera. */
async function mandar({ campos }: CargaPendiente): Promise<Resultado> {
  const form = new FormData();
  for (const [k, v] of campos) form.append(k, v);
  const { guardado } = await guardarMovimiento({}, form);
  return guardado ? "guardada" : "rechazada";
}

export const enviarPendientes = () => cola.enviar(mandar);
