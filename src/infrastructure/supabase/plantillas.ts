import type { SupabaseClient } from "@supabase/supabase-js";
import Decimal from "decimal.js";
import { z } from "zod";
import type { Plantilla } from "@/domain/plantilla";
import {
  NombreRepetido,
  type RepositorioPlantillas,
} from "@/domain/puertos/repositorios";

const filas = z.array(
  z.object({
    id: z.string(),
    nombre: z.string(),
    tipo: z.enum(["gasto", "ingreso"]),
    cuenta_id: z.string(),
    moneda: z.enum(["ARS", "USD"]),
    categoria_id: z.string(),
    monto_sugerido: z.string().nullable(),
  }),
);

/** Violación de un unique en Postgres. */
const DUPLICADO = "23505";

/** RLS limita todo al usuario de la sesión. */
export class PlantillasSupabase implements RepositorioPlantillas {
  constructor(private readonly cliente: SupabaseClient) {}

  async listar(): Promise<Plantilla[]> {
    const { data } = await this.cliente
      .from("plantillas")
      .select(
        "id, nombre, tipo, cuenta_id, moneda, categoria_id, monto_sugerido::text",
      )
      .order("nombre")
      .throwOnError();
    return filas.parse(data).map((f) => ({
      id: f.id,
      nombre: f.nombre,
      tipo: f.tipo,
      cuentaId: f.cuenta_id,
      moneda: f.moneda,
      categoriaId: f.categoria_id,
      montoSugerido: f.monto_sugerido
        ? new Decimal(f.monto_sugerido)
        : undefined,
    }));
  }

  async crear(p: Plantilla): Promise<void> {
    const { error } = await this.cliente.from("plantillas").insert({
      id: p.id,
      nombre: p.nombre,
      tipo: p.tipo,
      cuenta_id: p.cuentaId,
      moneda: p.moneda,
      categoria_id: p.categoriaId,
      monto_sugerido: p.montoSugerido?.toFixed(2) ?? null,
    });
    if (error?.code === DUPLICADO) throw new NombreRepetido();
    if (error) throw error;
  }

  async borrar(id: string): Promise<void> {
    await this.cliente.from("plantillas").delete().eq("id", id).throwOnError();
  }
}
