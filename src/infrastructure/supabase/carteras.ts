import type { SupabaseClient } from "@supabase/supabase-js";
import Decimal from "decimal.js";
import { z } from "zod";
import type { Cartera, FotoCartera } from "@/domain/cartera";
import { dinero } from "@/domain/dinero";
import type { LectorCarteras } from "@/domain/puertos/repositorios";

const moneda = z.enum(["ARS", "USD"]);
const posiciones = z.array(
  z.object({
    broker: z.string(),
    ticker: z.string(),
    descripcion: z.string(),
    clase: z.string(),
    cantidad: z.string(),
    moneda,
    precio: z.string(),
    valuacion: z.string(),
    actualizada_en: z.string(),
  }),
);
const saldos = z.array(
  z.object({
    broker: z.string(),
    moneda,
    plazo_dias: z.number(),
    monto: z.string(),
    actualizado_en: z.string(),
  }),
);
const corridas = z.array(
  z.object({
    broker: z.string(),
    resultado: z.enum(["ok", "rechazada", "error"]),
    terminada_en: z.string(),
  }),
);

const fotos = z.array(
  z.object({
    broker: z.string(),
    fecha: z.string(),
    moneda,
    monto: z.string(),
  }),
);

/** RLS limita todo al usuario de la sesión. */
export class CarterasSupabase implements LectorCarteras {
  constructor(private readonly cliente: SupabaseClient) {}

  async listar(): Promise<Cartera[]> {
    const [p, s, c] = await Promise.all([
      this.cliente
        .from("posiciones_broker")
        .select(
          "broker, ticker, descripcion, clase, cantidad::text, moneda, precio::text, valuacion::text, actualizada_en",
        )
        .order("valuacion", { ascending: false })
        .throwOnError(),
      this.cliente
        .from("saldos_broker")
        .select("broker, moneda, plazo_dias, monto::text, actualizado_en")
        .order("plazo_dias")
        .throwOnError(),
      // Alcanza con las últimas: una por broker, más la última exitosa.
      this.cliente
        .from("sync_runs")
        .select("broker, resultado, terminada_en")
        .order("terminada_en", { ascending: false })
        .limit(50)
        .throwOnError(),
    ]);

    const carteras = new Map<string, Cartera>();
    const de = (broker: string) => {
      let cartera = carteras.get(broker);
      if (!cartera) {
        cartera = { broker, posiciones: [], saldos: [] };
        carteras.set(broker, cartera);
      }
      return cartera;
    };

    for (const f of posiciones.parse(p.data)) {
      de(f.broker).posiciones.push({
        ticker: f.ticker,
        descripcion: f.descripcion,
        ...(f.clase ? { clase: f.clase } : {}),
        cantidad: new Decimal(f.cantidad),
        precio: dinero(f.precio, f.moneda),
        valuacion: dinero(f.valuacion, f.moneda),
      });
    }
    for (const f of saldos.parse(s.data)) {
      de(f.broker).saldos.push({
        dinero: dinero(f.monto, f.moneda),
        plazoDias: f.plazo_dias,
      });
    }
    for (const f of corridas.parse(c.data)) {
      const cartera = de(f.broker);
      cartera.ultimoIntento ??= {
        resultado: f.resultado,
        terminadoEn: f.terminada_en,
      };
      if (f.resultado === "ok") cartera.actualizadaEn ??= f.terminada_en;
    }
    return [...carteras.values()];
  }

  async fotos(desde: string): Promise<FotoCartera[]> {
    const { data } = await this.cliente
      .from("fotos_cartera")
      .select("broker, fecha, moneda, monto::text")
      .gte("fecha", desde)
      .order("fecha")
      .throwOnError();
    const porDia = new Map<string, FotoCartera>();
    for (const f of fotos.parse(data)) {
      const clave = `${f.broker}|${f.fecha}`;
      const foto = porDia.get(clave) ?? {
        broker: f.broker,
        fecha: f.fecha,
        montos: [],
      };
      foto.montos.push(dinero(f.monto, f.moneda));
      porDia.set(clave, foto);
    }
    return [...porDia.values()];
  }
}
