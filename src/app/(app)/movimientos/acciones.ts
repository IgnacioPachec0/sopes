"use server";

import { refresh } from "next/cache";
import { leerMonto } from "@/domain/dinero";
import { fechaEnArgentina } from "@/domain/fecha";
import { crearContainer } from "@/infrastructure/container";

/** Lo que el sheet necesita, en texto plano para cruzar al navegador. */
export interface DatosSheet {
  cuentas: { id: string; nombre: string; moneda: "ARS" | "USD" }[];
  categorias: { id: string; nombre: string }[];
  mep?: string;
  error?: string;
}

export async function datosParaCargar(): Promise<DatosSheet> {
  const container = await crearContainer();
  try {
    const { cuentas, categorias, mep } = await container.prepararCarga();
    return {
      cuentas: cuentas.map(({ id, nombre, saldo }) => ({
        id,
        nombre,
        moneda: saldo.moneda,
      })),
      categorias,
      mep: mep?.toString(),
    };
  } catch (error) {
    container.logger.error("carga_datos_fallo", { error });
    return {
      cuentas: [],
      categorias: [],
      error: "No pudimos traer tus cuentas. Cerrá y probá de nuevo.",
    };
  }
}

export interface EstadoGasto {
  /** El id del gasto recién guardado. */
  guardado?: string;
  error?: string;
}

const texto = (valor: FormDataEntryValue | null) =>
  typeof valor === "string" ? valor.trim() : "";

export async function guardarGasto(
  _previo: EstadoGasto,
  datos: FormData,
): Promise<EstadoGasto> {
  const cuentaId = texto(datos.get("cuenta"));
  const categoriaId = texto(datos.get("categoria"));
  let monto;
  try {
    monto = leerMonto(texto(datos.get("monto")));
  } catch {
    return { error: "Ingresá un monto." };
  }
  if (!monto.greaterThan(0)) return { error: "Ingresá un monto." };
  if (!cuentaId) return { error: "Elegí de qué cuenta salió." };
  if (!categoriaId) return { error: "Elegí una categoría." };

  const container = await crearContainer();
  try {
    const gasto = await container.registrarGasto({
      cuentaId,
      categoriaId,
      monto,
      fecha: fechaEnArgentina(new Date()),
    });
    refresh();
    return { guardado: gasto.id };
  } catch (error) {
    if (error instanceof RangeError) return { error: error.message };
    container.logger.error("guardar_gasto_fallo", { error });
    return { error: "No pudimos guardar el gasto. Probá de nuevo." };
  }
}
