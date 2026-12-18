import type { SupabaseClient } from "@supabase/supabase-js";
import Decimal from "decimal.js";
import { z } from "zod";
import { dinero } from "@/domain/dinero";
import type { Movimiento } from "@/domain/movimiento";
import type { RangoFechas } from "@/domain/puertos/broker";
import type { RepositorioMovimientos } from "@/domain/puertos/repositorios";

const moneda = z.enum(["ARS", "USD"]);

const comunes = {
  id: z.string(),
  cuenta_id: z.string(),
  monto: z.string(),
  moneda,
  fecha: z.string(),
  nota: z.string(),
  cotizacion_mep: z.string().nullable(),
};

const filas = z.array(
  z.discriminatedUnion("tipo", [
    z.object({
      ...comunes,
      tipo: z.enum(["gasto", "ingreso"]),
      categoria_id: z.string().nullable(),
    }),
    z.object({
      ...comunes,
      tipo: z.literal("transferencia"),
      cuenta_destino_id: z.string(),
      monto_destino: z.string(),
      moneda_destino: moneda,
    }),
  ]),
);

function aMovimiento(fila: z.infer<typeof filas>[number]): Movimiento {
  const base = {
    id: fila.id,
    cuentaId: fila.cuenta_id,
    dinero: dinero(fila.monto, fila.moneda),
    fecha: fila.fecha,
    nota: fila.nota,
    cotizacionMep: fila.cotizacion_mep
      ? new Decimal(fila.cotizacion_mep)
      : undefined,
  };
  if (fila.tipo === "transferencia") {
    return {
      ...base,
      tipo: fila.tipo,
      cuentaDestinoId: fila.cuenta_destino_id,
      dineroDestino: dinero(fila.monto_destino, fila.moneda_destino),
    };
  }
  return {
    ...base,
    tipo: fila.tipo,
    categoriaId: fila.categoria_id ?? undefined,
  };
}

function aFila(m: Movimiento) {
  const transferencia = m.tipo === "transferencia" ? m : undefined;
  return {
    id: m.id,
    tipo: m.tipo,
    cuenta_id: m.cuentaId,
    monto: m.dinero.monto.toFixed(2),
    moneda: m.dinero.moneda,
    cuenta_destino_id: transferencia?.cuentaDestinoId ?? null,
    monto_destino: transferencia?.dineroDestino.monto.toFixed(2) ?? null,
    moneda_destino: transferencia?.dineroDestino.moneda ?? null,
    categoria_id: m.tipo === "transferencia" ? null : (m.categoriaId ?? null),
    fecha: m.fecha,
    nota: m.nota,
    cotizacion_mep: m.cotizacionMep?.toFixed(4) ?? null,
  };
}

// Los numeric como texto: así no pasan por number y no pierden precisión.
const COLUMNAS =
  "id, tipo, cuenta_id, monto::text, moneda, cuenta_destino_id, monto_destino::text, moneda_destino, categoria_id, fecha, nota, cotizacion_mep::text";

/** RLS limita todo al usuario de la sesión. */
export class MovimientosSupabase implements RepositorioMovimientos {
  constructor(private readonly cliente: SupabaseClient) {}

  async guardar(movimiento: Movimiento): Promise<void> {
    await this.cliente
      .from("movimientos")
      .upsert(aFila(movimiento))
      .throwOnError();
  }

  async borrar(id: string): Promise<void> {
    await this.cliente.from("movimientos").delete().eq("id", id).throwOnError();
  }

  async listar({ desde, hasta }: RangoFechas): Promise<Movimiento[]> {
    const { data } = await this.cliente
      .from("movimientos")
      .select(COLUMNAS)
      .gte("fecha", desde)
      .lte("fecha", hasta)
      .order("fecha", { ascending: false })
      .order("creado_en", { ascending: false })
      .throwOnError();
    return filas.parse(data).map(aMovimiento);
  }

  async buscar(id: string): Promise<Movimiento | undefined> {
    const { data } = await this.cliente
      .from("movimientos")
      .select(COLUMNAS)
      .eq("id", id)
      .throwOnError();
    const [fila] = filas.parse(data);
    return fila && aMovimiento(fila);
  }
}
