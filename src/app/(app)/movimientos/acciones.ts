"use server";

import { refresh } from "next/cache";
import type { DatosCarga } from "@/application/registrar-carga";
import { leerMonto } from "@/domain/dinero";
import { esFechaValida, fechaEnArgentina } from "@/domain/fecha";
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

export type TipoCarga = "gasto" | "ingreso" | "transferencia";

export interface EstadoCarga {
  /** El movimiento recién guardado, para poder deshacerlo. */
  guardado?: { id: string; tipo: TipoCarga; editado: boolean };
  error?: string;
}

const texto = (valor: FormDataEntryValue | null) =>
  typeof valor === "string" ? valor.trim() : "";

/** Un monto positivo, o undefined si no se escribió uno válido. */
function montoPositivo(valor: string) {
  try {
    const monto = leerMonto(valor);
    return monto.greaterThan(0) ? monto : undefined;
  } catch {
    return undefined;
  }
}

export async function guardarMovimiento(
  _previo: EstadoCarga,
  datos: FormData,
): Promise<EstadoCarga> {
  // Con id, se edita ese movimiento; sin id, se carga uno nuevo.
  const id = texto(datos.get("id"));
  const tipo = texto(datos.get("tipo")) as TipoCarga;
  const cuentaId = texto(datos.get("cuenta"));
  const fecha = texto(datos.get("fecha"));
  const nota = texto(datos.get("nota")).slice(0, 140);
  const monto = montoPositivo(texto(datos.get("monto")));

  if (!["gasto", "ingreso", "transferencia"].includes(tipo)) return {};
  if (!monto) return { error: "Ingresá un monto." };
  if (!cuentaId) return { error: "Elegí una cuenta." };
  if (!esFechaValida(fecha) || fecha > fechaEnArgentina(new Date())) {
    return { error: "Elegí una fecha de hoy para atrás." };
  }

  const container = await crearContainer();
  const guardar = (carga: DatosCarga) =>
    id ? container.editarCarga(id, carga) : container.registrarCarga(carga);
  try {
    let movimiento;
    if (tipo === "transferencia") {
      const cuentaDestinoId = texto(datos.get("destino"));
      if (!cuentaDestinoId || cuentaDestinoId === cuentaId) {
        return { error: "Elegí otra cuenta de destino." };
      }
      movimiento = await guardar({
        tipo,
        cuentaId,
        cuentaDestinoId,
        monto,
        montoDestino: montoPositivo(texto(datos.get("montoDestino"))),
        fecha,
        nota,
      });
    } else {
      const categoriaId = texto(datos.get("categoria"));
      if (!categoriaId) return { error: "Elegí una categoría." };
      movimiento = await guardar({
        tipo,
        cuentaId,
        categoriaId,
        monto,
        fecha,
        nota,
      });
    }
    refresh();
    return { guardado: { id: movimiento.id, tipo, editado: Boolean(id) } };
  } catch (error) {
    if (error instanceof RangeError) return { error: error.message };
    container.logger.error("guardar_movimiento_fallo", { error });
    return { error: "No pudimos guardarlo. Probá de nuevo." };
  }
}

/** Para "Deshacer" del aviso de guardado y "Borrar" del detalle. */
export async function borrarMovimiento(id: string): Promise<boolean> {
  const container = await crearContainer();
  try {
    await container.borrarMovimiento(id);
    refresh();
    return true;
  } catch (error) {
    container.logger.error("borrar_movimiento_fallo", { error });
    return false;
  }
}
