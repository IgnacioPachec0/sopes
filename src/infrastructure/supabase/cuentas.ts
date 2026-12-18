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
    archivada_en: z.string().nullable(),
  }),
);

/** RLS limita todo al usuario de la sesión. */
export class CuentasSupabase implements RepositorioCuentas {
  constructor(private readonly cliente: SupabaseClient) {}

  async listar(): Promise<Cuenta[]> {
    const { data } = await this.cliente
      .from("cuentas_con_saldo")
      .select("id, nombre, tipo, moneda, saldo::text, archivada_en")
      .order("nombre")
      .throwOnError();
    return filas
      .parse(data)
      .map(({ moneda, saldo, archivada_en, ...cuenta }) => ({
        ...cuenta,
        saldo: dinero(saldo, moneda),
        ...(archivada_en ? { archivada: true } : {}),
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

  async archivar(id: string, archivada: boolean): Promise<void> {
    await this.cliente
      .from("cuentas")
      .update({ archivada_en: archivada ? new Date().toISOString() : null })
      .eq("id", id)
      .throwOnError();
  }
}
