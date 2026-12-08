import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Cuenta } from "@/domain/cuenta";
import { dinero } from "@/domain/dinero";
import type { RepositorioCuentas } from "@/domain/puertos/repositorios";

const filas = z.array(
  z.object({
    id: z.string(),
    nombre: z.string(),
    tipo: z.enum(["efectivo", "banco", "billetera", "inversion"]),
    moneda: z.enum(["ARS", "USD"]),
    saldo: z.string(),
  }),
);

/** RLS limita todo al usuario de la sesión. */
export class CuentasSupabase implements RepositorioCuentas {
  constructor(private readonly cliente: SupabaseClient) {}

  async listar(): Promise<Cuenta[]> {
    const { data } = await this.cliente
      .from("cuentas_con_saldo")
      .select("id, nombre, tipo, moneda, saldo::text")
      .order("nombre")
      .throwOnError();
    return filas.parse(data).map(({ moneda, saldo, ...cuenta }) => ({
      ...cuenta,
      saldo: dinero(saldo, moneda),
    }));
  }

  async crear({ id, nombre, tipo, saldo }: Cuenta): Promise<void> {
    await this.cliente
      .from("cuentas")
      .insert({
        id,
        nombre,
        tipo,
        moneda: saldo.moneda,
        saldo_inicial: saldo.monto.toFixed(2),
      })
      .throwOnError();
  }
}
