import type { SupabaseClient } from "@supabase/supabase-js";
import Decimal from "decimal.js";
import { z } from "zod";
import type { Presupuesto } from "@/domain/presupuesto";
import type { RepositorioPresupuestos } from "@/domain/puertos/repositorios";

// En la base, el mes es su primer día: 2026-12 se guarda como 2026-12-01.
const filas = z.array(
  z.object({
    categoria_id: z.string(),
    mes: z.string(),
    monto_usd: z.string(),
  }),
);

/** RLS limita todo al usuario de la sesión. */
export class PresupuestosSupabase implements RepositorioPresupuestos {
  constructor(private readonly cliente: SupabaseClient) {}

  async listarHasta(mes: string): Promise<Presupuesto[]> {
    const { data } = await this.cliente
      .from("presupuestos")
      .select("categoria_id, mes, monto_usd::text")
      .lte("mes", `${mes}-01`)
      .throwOnError();
    return filas.parse(data).map((f) => ({
      categoriaId: f.categoria_id,
      mes: f.mes.slice(0, 7),
      montoUsd: new Decimal(f.monto_usd),
    }));
  }

  async fijar({ categoriaId, mes, montoUsd }: Presupuesto): Promise<void> {
    // usuario_id lo pone la base (auth.uid()) antes de buscar el conflicto.
    await this.cliente
      .from("presupuestos")
      .upsert(
        {
          categoria_id: categoriaId,
          mes: `${mes}-01`,
          monto_usd: montoUsd.toFixed(2),
        },
        { onConflict: "usuario_id,categoria_id,mes" },
      )
      .throwOnError();
  }

  async quitar(categoriaId: string): Promise<void> {
    await this.cliente
      .from("presupuestos")
      .delete()
      .eq("categoria_id", categoriaId)
      .throwOnError();
  }
}
