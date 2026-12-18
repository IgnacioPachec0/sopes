import type { Autenticacion } from "@/domain/puertos/autenticacion";

interface Deps {
  autenticacion: Autenticacion;
  /** En minúsculas. */
  emailsPermitidos: readonly string[];
}

const normalizar = (email: string) => email.trim().toLowerCase();

/** Si el email no está invitado no hace nada, para no revelar quién lo está. */
export function pedirCodigo({ autenticacion, emailsPermitidos }: Deps) {
  return async (emailIngresado: string): Promise<void> => {
    const email = normalizar(emailIngresado);
    if (emailsPermitidos.includes(email)) {
      await autenticacion.enviarCodigo(email);
    }
  };
}

export function verificarCodigo({ autenticacion, emailsPermitidos }: Deps) {
  return async (
    emailIngresado: string,
    ingresado: string,
  ): Promise<boolean> => {
    const email = normalizar(emailIngresado);
    const codigo = ingresado.replace(/\s/g, "");
    if (!emailsPermitidos.includes(email) || !/^\d{6,10}$/.test(codigo)) {
      return false;
    }
    return autenticacion.verificarCodigo(email, codigo);
  };
}
