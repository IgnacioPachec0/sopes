"use server";

import { refresh } from "next/cache";
import { CredencialesRechazadas } from "@/application/conectar-broker";
import { crearContainer } from "@/infrastructure/container";

export interface EstadoConexion {
  conectado?: boolean;
  error?: string;
}

/**
 * Recibe las claves del formulario, las valida contra el broker y las guarda
 * cifradas. Nunca las devuelve ni las loguea: la respuesta solo dice si anduvo.
 */
export async function conectar(
  brokerId: string,
  credenciales: Record<string, string>,
): Promise<EstadoConexion> {
  const container = await crearContainer();
  try {
    await container.conectarBroker(brokerId, credenciales);
    refresh();
    return { conectado: true };
  } catch (error) {
    if (
      error instanceof CredencialesRechazadas ||
      error instanceof RangeError
    ) {
      return { error: error.message };
    }
    // Solo el nombre del error: el mensaje o la causa podrían traer datos.
    container.logger.error("conectar_broker_fallo", {
      broker: brokerId,
      tipo: error instanceof Error ? error.name : typeof error,
    });
    return {
      error: "No pudimos hablar con el broker. Probá de nuevo en un rato.",
    };
  }
}

export async function desconectar(
  brokerId: string,
): Promise<{ error?: string }> {
  const container = await crearContainer();
  try {
    await container.desconectarBroker(brokerId);
    refresh();
    return {};
  } catch (error) {
    container.logger.error("desconectar_broker_fallo", {
      broker: brokerId,
      tipo: error instanceof Error ? error.name : typeof error,
    });
    return { error: "No pudimos desconectarlo. Probá de nuevo." };
  }
}
