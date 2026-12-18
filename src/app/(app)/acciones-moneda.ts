"use server";

import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { COOKIE_MONEDA } from "./preferencias";

const UN_ANIO = 60 * 60 * 24 * 365;

/** Guarda la moneda elegida y vuelve a dibujar la pantalla con ella. */
export async function elegirMoneda(moneda: string): Promise<void> {
  if (moneda !== "USD" && moneda !== "ARS") return;
  (await cookies()).set(COOKIE_MONEDA, moneda, {
    maxAge: UN_ANIO,
    sameSite: "lax",
    // Es una preferencia, no un dato sensible.
    httpOnly: true,
    path: "/",
  });
  refresh();
}
