import type { FabricaBroker, RangoFechas } from "@/domain/puertos/broker";
import type { RepositorioSyncBrokers } from "@/domain/puertos/repositorios";

export interface ResultadoSync {
  ok: number;
  rechazadas: number;
  errores: number;
}

/**
 * Recorre las conexiones activas y trae de cada broker saldos, posiciones y
 * movimientos del rango. Un usuario que falla no frena a los demás.
 * Idempotente: se puede cortar y reintentar.
 */
export function sincronizarBrokers(deps: {
  brokers: { obtener(id: string): FabricaBroker | undefined };
  sync: RepositorioSyncBrokers;
  /** Para loguear sin datos sensibles: solo ids y códigos. */
  avisar?: (evento: string, datos: Record<string, unknown>) => void;
}) {
  return async (rango: RangoFechas): Promise<ResultadoSync> => {
    const resultado: ResultadoSync = { ok: 0, rechazadas: 0, errores: 0 };

    for (const {
      usuarioId,
      broker,
      credenciales,
    } of await deps.sync.conexionesActivas()) {
      const fallar = async (rechazada: boolean, error: string) => {
        await deps.sync.registrarFallo(usuarioId, broker, { rechazada, error });
        deps.avisar?.("sync_broker_fallo", { usuarioId, broker, error });
        if (rechazada) resultado.rechazadas++;
        else resultado.errores++;
      };

      const fabrica = deps.brokers.obtener(broker);
      if (!fabrica) {
        await fallar(false, "broker_desconocido");
        continue;
      }
      try {
        const adaptador = fabrica.crear(credenciales);
        if (!(await adaptador.validarCredenciales())) {
          await fallar(true, "credenciales_rechazadas");
          continue;
        }
        const [saldos, posiciones, movimientos] = await Promise.all([
          adaptador.obtenerSaldos(),
          adaptador.obtenerPosiciones(),
          adaptador.obtenerMovimientos(rango),
        ]);
        await deps.sync.guardar(usuarioId, broker, {
          saldos,
          posiciones,
          movimientos,
        });
        resultado.ok++;
      } catch (error) {
        // El nombre del error y nada más: el mensaje podría traer datos.
        await fallar(
          false,
          error instanceof Error ? error.name : "desconocido",
        );
      }
    }
    return resultado;
  };
}
