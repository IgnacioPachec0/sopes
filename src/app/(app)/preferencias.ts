import { cookies } from "next/headers";
import type { Moneda } from "@/domain/dinero";

export const COOKIE_MONEDA = "sopes.moneda";

/** En qué moneda quiere ver los totales. USD si todavía no eligió. */
export async function leerMoneda(): Promise<Moneda> {
  const valor = (await cookies()).get(COOKIE_MONEDA)?.value;
  return valor === "ARS" ? "ARS" : "USD";
}
