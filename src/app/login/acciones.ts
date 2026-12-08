"use server";

import { redirect } from "next/navigation";
import { crearContainer } from "@/infrastructure/container";

export interface EstadoLogin {
  /** Presente cuando ya se pidió el código. */
  email?: string;
  error?: string;
}

const texto = (valor: FormDataEntryValue | null) =>
  typeof valor === "string" ? valor.trim() : "";

export async function pedirCodigo(
  _previo: EstadoLogin,
  datos: FormData,
): Promise<EstadoLogin> {
  const email = texto(datos.get("email"));
  if (!email) return { error: "Escribí tu email." };

  const container = await crearContainer();
  try {
    await container.pedirCodigo(email);
  } catch (error) {
    container.logger.error("login_envio_fallo", { error });
    return {
      error:
        "No pudimos mandarte el código. Esperá un minuto y probá de nuevo.",
    };
  }
  return { email };
}

export async function verificarCodigo(
  { email }: EstadoLogin,
  datos: FormData,
): Promise<EstadoLogin> {
  if (!email) return {};

  const container = await crearContainer();
  let valido: boolean;
  try {
    valido = await container.verificarCodigo(email, texto(datos.get("codigo")));
  } catch (error) {
    container.logger.error("login_verificacion_fallo", { error });
    return { email, error: "Algo falló de nuestro lado. Probá de nuevo." };
  }
  if (!valido) {
    return { email, error: "El código no es correcto o ya venció." };
  }
  redirect("/");
}

export async function salir(): Promise<void> {
  const { cerrarSesion } = await crearContainer();
  await cerrarSesion();
  redirect("/login");
}
