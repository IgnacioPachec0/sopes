"use server";

import { refresh } from "next/cache";
import type { DatosCarga } from "@/application/registrar-carga";
import { leerMonto } from "@/domain/dinero";
import { esFechaValida, fechaEnArgentina } from "@/domain/fecha";
import { NombreRepetido } from "@/domain/puertos/repositorios";
import { crearContainer } from "@/infrastructure/container";

/** Lo que el sheet necesita, en texto plano para cruzar al navegador. */
export interface DatosSheet {
  cuentas: { id: string; nombre: string; moneda: "ARS" | "USD" }[];
  categorias: { id: string; nombre: string }[];
  plantillas: {
    id: string;
    nombre: string;
    tipo: "gasto" | "ingreso";
    cuentaId: string;
    categoriaId: string;
    /** Como se teclea: "3500,5". */
    monto?: string;
  }[];
  mep?: string;
  error?: string;
}

export async function datosParaCargar(): Promise<DatosSheet> {
  const container = await crearContainer();
  try {
    const { cuentas, categorias, plantillas, mep } =
      await container.prepararCarga();
    return {
      cuentas: cuentas.map(({ id, nombre, saldo }) => ({
        id,
        nombre,
        moneda: saldo.moneda,
      })),
      categorias,
      plantillas: plantillas.map((p) => ({
        id: p.id,
        nombre: p.nombre,
        tipo: p.tipo,
        cuentaId: p.cuentaId,
        categoriaId: p.categoriaId,
        monto: p.montoSugerido?.toFixed().replace(".", ","),
      })),
      mep: mep?.toString(),
    };
  } catch (error) {
    container.logger.error("carga_datos_fallo", { error });
    return {
      cuentas: [],
      categorias: [],
      plantillas: [],
      error: "No pudimos traer tus cuentas. Cerrá y probá de nuevo.",
    };
  }
}

export type TipoCarga = "gasto" | "ingreso" | "transferencia";

export interface EstadoCarga {
  /** El movimiento recién guardado, para poder deshacerlo. */
  guardado?: {
    id: string;
    tipo: TipoCarga;
    editado: boolean;
    /** Sin señal: quedó en la cola del celular y se manda al volver. */
    enCola?: boolean;
    /** Si se pidió guardarlo también como atajo: si se pudo, o por qué no. */
    atajo?: { ok: true } | { ok: false; error: string };
  };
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

  // Una carga nueva trae el id que armó el navegador: si se reintenta (la
  // cola sin señal), se pisa a sí misma en vez de duplicarse.
  const idNuevo = texto(datos.get("idNuevo")) || undefined;

  const container = await crearContainer();
  const guardar = (carga: DatosCarga) =>
    id
      ? container.editarCarga(id, carga)
      : container.registrarCarga(carga, idNuevo);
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
    // El atajo es un extra: si falla, el movimiento igual queda guardado.
    let atajo: NonNullable<EstadoCarga["guardado"]>["atajo"];
    if (!id && tipo !== "transferencia" && datos.get("atajo") === "on") {
      try {
        await container.guardarPlantilla({
          nombre: texto(datos.get("nombreAtajo")),
          tipo,
          cuentaId,
          categoriaId: texto(datos.get("categoria")),
          montoSugerido:
            datos.get("recordarMonto") === "on" ? monto : undefined,
        });
        atajo = { ok: true };
      } catch (error) {
        const conocido =
          error instanceof RangeError || error instanceof NombreRepetido;
        if (!conocido) container.logger.error("guardar_atajo_fallo", { error });
        atajo = {
          ok: false,
          error: conocido ? error.message : "No pudimos guardar el atajo.",
        };
      }
    }
    refresh();
    return {
      guardado: { id: movimiento.id, tipo, editado: Boolean(id), atajo },
    };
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

/** Quita un atajo. Los movimientos que se cargaron con él quedan. */
export async function borrarPlantilla(id: string): Promise<boolean> {
  const container = await crearContainer();
  try {
    await container.borrarPlantilla(id);
    return true;
  } catch (error) {
    container.logger.error("borrar_atajo_fallo", { error });
    return false;
  }
}
