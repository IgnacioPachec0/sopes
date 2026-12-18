"use server";

import { refresh } from "next/cache";
import type { TipoCuenta } from "@/domain/cuenta";
import { dinero, leerMonto, type Moneda } from "@/domain/dinero";
import { crearContainer } from "@/infrastructure/container";

export interface EstadoAlta {
  /** El id de la cuenta recién creada. */
  creada?: string;
  error?: string;
}

const TIPOS: TipoCuenta[] = ["banco", "billetera", "efectivo", "inversion"];
const MONEDAS: Moneda[] = ["ARS", "USD"];

const texto = (valor: FormDataEntryValue | null) =>
  typeof valor === "string" ? valor.trim() : "";

export async function agregarCuenta(
  _previo: EstadoAlta,
  datos: FormData,
): Promise<EstadoAlta> {
  const nombre = texto(datos.get("nombre"));
  const tipo = texto(datos.get("tipo")) as TipoCuenta;
  const moneda = texto(datos.get("moneda")) as Moneda;
  const saldo = texto(datos.get("saldo")) || "0";

  if (!nombre) return { error: "Poné un nombre para la cuenta." };
  if (!TIPOS.includes(tipo) || !MONEDAS.includes(moneda)) {
    return { error: "Elegí el tipo y la moneda." };
  }
  let monto;
  try {
    monto = leerMonto(saldo);
  } catch {
    return { error: "El saldo tiene que ser un número, como 1.500,50." };
  }

  const container = await crearContainer();
  try {
    const cuenta = await container.crearCuenta({
      nombre,
      tipo,
      saldo: dinero(monto, moneda),
    });
    refresh();
    return { creada: cuenta.id };
  } catch (error) {
    if (error instanceof RangeError) {
      return { error: "El saldo puede tener hasta 2 decimales." };
    }
    container.logger.error("alta_cuenta_fallo", { error });
    return { error: "No pudimos guardar la cuenta. Probá de nuevo." };
  }
}

/** Archiva (o desarchiva) una cuenta. Devuelve el error a mostrar, si hubo. */
export async function archivar(
  id: string,
  archivada: boolean,
): Promise<{ error?: string }> {
  const container = await crearContainer();
  try {
    await container.archivarCuenta(id, archivada);
    refresh();
    return {};
  } catch (error) {
    if (error instanceof RangeError) return { error: error.message };
    container.logger.error("archivar_cuenta_fallo", { error });
    return { error: "No pudimos cambiarla. Probá de nuevo." };
  }
}
