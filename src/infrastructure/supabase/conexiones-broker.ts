import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Credenciales } from "@/domain/puertos/broker";
import type {
  ConexionBroker,
  RepositorioConexionesBroker,
} from "@/domain/puertos/repositorios";

const filas = z.array(
  z.object({
    broker: z.string(),
    estado: z.enum(["activa", "rechazada"]),
    conectada_en: z.string(),
  }),
);

/**
 * Las claves se mandan a una función de la base que las cifra en Vault. La
 * tabla no las tiene y la sesión no puede leer Vault: no hay camino de vuelta.
 */
export class ConexionesBrokerSupabase implements RepositorioConexionesBroker {
  constructor(private readonly cliente: SupabaseClient) {}

  async listar(): Promise<ConexionBroker[]> {
    const { data } = await this.cliente
      .from("credenciales_broker")
      .select("broker, estado, conectada_en")
      .order("broker")
      .throwOnError();
    return filas.parse(data).map((f) => ({
      broker: f.broker,
      estado: f.estado,
      conectadaEn: f.conectada_en,
    }));
  }

  async guardar(broker: string, credenciales: Credenciales): Promise<void> {
    await this.cliente
      .rpc("guardar_credenciales_broker", {
        p_broker: broker,
        p_credenciales: JSON.stringify(credenciales),
      })
      .throwOnError();
  }

  async desconectar(broker: string): Promise<void> {
    await this.cliente
      .rpc("desconectar_broker", { p_broker: broker })
      .throwOnError();
  }
}
