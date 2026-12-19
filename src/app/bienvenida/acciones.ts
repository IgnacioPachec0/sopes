"use server";

import { redirect } from "next/navigation";
import { CUENTAS_SUGERIDAS } from "@/components/bienvenida/sugeridas";
import { dinero, leerMonto } from "@/domain/dinero";
import { crearContainer } from "@/infrastructure/container";

export interface EstadoPrimerasCuentas {
  error?: string;
}

const texto = (valor: FormDataEntryValue | null) =>
  typeof valor === "string" ? valor.trim() : "";

/** Crea las cuentas elegidas en la bienvenida y pasa al paso siguiente. */
export async function crearPrimerasCuentas(
  _previo: EstadoPrimerasCuentas,
  datos: FormData,
): Promise<EstadoPrimerasCuentas> {
  // Solo índices de la lista: el tipo y la moneda no los decide el navegador.
  const indices = [...new Set(datos.getAll("elegidas").map(Number))].filter(
    (i) => Number.isInteger(i) && CUENTAS_SUGERIDAS[i],
  );
  if (indices.length === 0) return { error: "Elegí al menos una cuenta." };

  let lista;
  try {
    lista = indices.map((i) => {
      const { nombre, tipo, moneda } = CUENTAS_SUGERIDAS[i]!;
      return {
        nombre: texto(datos.get(`nombre-${i}`)) || nombre,
        tipo,
        saldo: dinero(leerMonto(texto(datos.get(`saldo-${i}`)) || "0"), moneda),
      };
    });
  } catch {
    return {
      error: "Revisá los saldos: tienen que ser números, como 1.500,50.",
    };
  }

  const container = await crearContainer();
  try {
    await container.crearCuentas(lista);
  } catch (error) {
    if (error instanceof RangeError) {
      return { error: "Revisá los nombres y los saldos (hasta 2 decimales)." };
    }
    container.logger.error("primeras_cuentas_fallo", {
      tipo: error instanceof Error ? error.name : typeof error,
    });
    return { error: "No pudimos crear las cuentas. Probá de nuevo." };
  }
  // Sin un broker disponible, el paso 3 no tiene nada que ofrecer.
  redirect(container.brokers.obtener("ppi") ? "/bienvenida?paso=3" : "/");
}
