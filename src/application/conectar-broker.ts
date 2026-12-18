import type { Credenciales, FabricaBroker } from "@/domain/puertos/broker";
import type { RepositorioConexionesBroker } from "@/domain/puertos/repositorios";

/** El broker contestó que esas claves no sirven. */
export class CredencialesRechazadas extends Error {
  constructor(broker: string) {
    super(`${broker} no aceptó esas claves. Revisalas y probá de nuevo.`);
    this.name = "CredencialesRechazadas";
  }
}

/**
 * Conecta un broker: primero le pregunta al broker si las claves sirven y
 * solo entonces las guarda. Así nunca queda guardada una clave mal copiada.
 */
export function conectarBroker(deps: {
  brokers: { obtener(id: string): FabricaBroker | undefined };
  conexiones: RepositorioConexionesBroker;
}) {
  return async (brokerId: string, credenciales: Credenciales) => {
    const fabrica = deps.brokers.obtener(brokerId);
    if (!fabrica) throw new RangeError("Ese broker no está disponible.");

    // Solo los campos que pide el broker, sin espacios de más al copiar.
    const limpias: Record<string, string> = {};
    for (const { clave, etiqueta } of fabrica.campos) {
      const valor = (credenciales[clave] ?? "").trim();
      if (!valor) throw new RangeError(`Falta completar “${etiqueta}”.`);
      limpias[clave] = valor;
    }

    if (!(await fabrica.crear(limpias).validarCredenciales())) {
      throw new CredencialesRechazadas(fabrica.nombre);
    }
    await deps.conexiones.guardar(fabrica.id, limpias);
  };
}
