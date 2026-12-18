"use server";

import { refresh } from "next/cache";
import type { TopeElegido } from "@/application/presupuestos";
import { leerMonto } from "@/domain/dinero";
import { fechaEnArgentina } from "@/domain/fecha";
import { crearContainer } from "@/infrastructure/container";

export interface EstadoPresupuestos {
  guardado?: number;
  error?: string;
}

const PREFIJO = "tope:";

/** Cada campo `tope:<categoría>` del formulario es un tope en USD; vacío, sin tope. */
export async function guardarPresupuestos(
  _previo: EstadoPresupuestos,
  datos: FormData,
): Promise<EstadoPresupuestos> {
  const topes: TopeElegido[] = [];
  for (const [campo, valor] of datos.entries()) {
    if (!campo.startsWith(PREFIJO) || typeof valor !== "string") continue;
    const categoriaId = campo.slice(PREFIJO.length);
    if (!valor.trim()) {
      topes.push({ categoriaId });
      continue;
    }
    try {
      topes.push({ categoriaId, montoUsd: leerMonto(valor) });
    } catch {
      return { error: "Los topes tienen que ser números, como 250 o 99,50." };
    }
  }

  const container = await crearContainer();
  try {
    const mes = fechaEnArgentina(new Date()).slice(0, 7);
    await container.definirPresupuestos(mes, topes);
    refresh();
    return { guardado: Date.now() };
  } catch (error) {
    if (error instanceof RangeError) {
      return {
        error: "Cada tope tiene que ser mayor a cero, con hasta 2 decimales.",
      };
    }
    container.logger.error("presupuestos_fallo", { error });
    return { error: "No pudimos guardar los topes. Probá de nuevo." };
  }
}
