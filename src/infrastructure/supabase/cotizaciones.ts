import type { SupabaseClient } from "@supabase/supabase-js";
import Decimal from "decimal.js";
import { z } from "zod";
import {
  CotizacionNoDisponible,
  type ProveedorCotizaciones,
} from "@/domain/puertos/cotizaciones";

// Los numeric se piden como texto: como número JSON perderían precisión.
const filas = z.array(z.object({ venta: z.string() }));

export class CotizacionesSupabase implements ProveedorCotizaciones {
  constructor(private readonly cliente: SupabaseClient) {}

  async obtenerMep(): Promise<Decimal> {
    const { data } = await this.cliente
      .from("cotizaciones")
      .select("venta::text")
      .eq("tipo", "mep")
      .order("fecha_hora", { ascending: false })
      .limit(1)
      .throwOnError();
    const [ultima] = filas.parse(data);
    if (!ultima) throw new CotizacionNoDisponible();
    return new Decimal(ultima.venta);
  }
}
