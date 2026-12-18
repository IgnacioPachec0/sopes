import type { SupabaseClient } from "@supabase/supabase-js";
import Decimal from "decimal.js";
import { z } from "zod";
import {
  type CotizacionMep,
  CotizacionNoDisponible,
  type LectorUltimaMep,
  type ProveedorCotizaciones,
} from "@/domain/puertos/cotizaciones";

// Los numeric se piden como texto: como número JSON perderían precisión.
const filas = z.array(z.object({ venta: z.string(), fecha_hora: z.string() }));

export class CotizacionesSupabase
  implements ProveedorCotizaciones, LectorUltimaMep
{
  constructor(private readonly cliente: SupabaseClient) {}

  async obtenerMep(): Promise<Decimal> {
    return (await this.ultimaMep()).venta;
  }

  async ultimaMep(): Promise<CotizacionMep> {
    const { data } = await this.cliente
      .from("cotizaciones")
      .select("venta::text, fecha_hora")
      .eq("tipo", "mep")
      .order("fecha_hora", { ascending: false })
      .limit(1)
      .throwOnError();
    const [ultima] = filas.parse(data);
    if (!ultima) throw new CotizacionNoDisponible();
    return {
      venta: new Decimal(ultima.venta),
      fechaHora: new Date(ultima.fecha_hora),
    };
  }
}
