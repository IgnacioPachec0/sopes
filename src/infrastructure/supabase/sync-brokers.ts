import { z } from "zod";
import type {
  ConexionParaSincronizar,
  FotoBroker,
  RepositorioSyncBrokers,
} from "@/domain/puertos/repositorios";

/**
 * Para el worker sync-brokers. Usa el service role, así que ve a todos los
 * usuarios: nunca se usa desde la app. Habla con PostgREST con `fetch` y nada
 * más, para correr igual en Node (tests) y en Deno (Edge Function).
 */

const conexiones = z.array(
  z.object({
    usuario_id: z.string(),
    broker: z.string(),
    credenciales: z.string(),
  }),
);
const credenciales = z.record(z.string(), z.string());

export class SyncBrokersSupabase implements RepositorioSyncBrokers {
  constructor(
    private readonly config: { supabaseUrl: string; serviceRoleKey: string },
    private readonly pedir: typeof fetch = fetch,
  ) {}

  private async rpc(funcion: string, cuerpo: object = {}): Promise<unknown> {
    const clave = this.config.serviceRoleKey;
    const respuesta = await this.pedir(
      `${this.config.supabaseUrl}/rest/v1/rpc/${funcion}`,
      {
        method: "POST",
        headers: {
          apikey: clave,
          // Las claves nuevas (sb_secret_…) no son JWT y van solo en apikey.
          ...(clave.startsWith("sb_")
            ? {}
            : { authorization: `Bearer ${clave}` }),
          "content-type": "application/json",
        },
        body: JSON.stringify(cuerpo),
        signal: AbortSignal.timeout(20_000),
      },
    );
    if (!respuesta.ok) {
      throw new Error(`La base respondió ${respuesta.status} en ${funcion}`);
    }
    const texto = await respuesta.text();
    return texto ? JSON.parse(texto) : null;
  }

  async conexionesActivas(): Promise<ConexionParaSincronizar[]> {
    const filas = conexiones.parse(
      await this.rpc("credenciales_para_sincronizar"),
    );
    return filas.map((f) => ({
      usuarioId: f.usuario_id,
      broker: f.broker,
      credenciales: credenciales.parse(JSON.parse(f.credenciales)),
    }));
  }

  async guardar(
    usuarioId: string,
    broker: string,
    { saldos, posiciones, movimientos }: FotoBroker,
  ): Promise<void> {
    // Los montos van como texto: un número de JSON perdería precisión.
    await this.rpc("guardar_sync_broker", {
      p_usuario: usuarioId,
      p_broker: broker,
      p_datos: {
        saldos: saldos.map((s) => ({
          moneda: s.dinero.moneda,
          plazo_dias: s.plazoDias,
          monto: s.dinero.monto.toString(),
        })),
        posiciones: posiciones.map((p) => ({
          ticker: p.ticker,
          descripcion: p.descripcion,
          clase: p.clase ?? "",
          cantidad: p.cantidad.toString(),
          moneda: p.valuacion.moneda,
          precio: p.precio.monto.toString(),
          valuacion: p.valuacion.monto.toString(),
        })),
        movimientos: movimientos.map((m) => ({
          id_externo: m.idExterno,
          fecha: m.fecha,
          tipo: m.tipo,
          descripcion: m.descripcion,
          ticker: m.ticker ?? null,
          cantidad: m.cantidad?.toString() ?? null,
          monto: m.monto.toString(),
          moneda: m.moneda,
        })),
      },
    });
  }

  async registrarFallo(
    usuarioId: string,
    broker: string,
    fallo: { rechazada: boolean; error: string },
  ): Promise<void> {
    await this.rpc("registrar_fallo_sync_broker", {
      p_usuario: usuarioId,
      p_broker: broker,
      p_rechazada: fallo.rechazada,
      p_error: fallo.error,
    });
  }
}
