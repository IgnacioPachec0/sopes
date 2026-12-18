import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Categoria } from "@/domain/categoria";
import type { LectorCategorias } from "@/domain/puertos/repositorios";

const filas = z.array(z.object({ id: z.string(), nombre: z.string() }));

/** RLS limita todo al usuario de la sesión. */
export class CategoriasSupabase implements LectorCategorias {
  constructor(private readonly cliente: SupabaseClient) {}

  async listar(): Promise<Categoria[]> {
    const { data } = await this.cliente
      .from("categorias")
      .select("id, nombre")
      .order("nombre")
      .throwOnError();
    return filas.parse(data);
  }
}
