import type { SupabaseClient } from "@supabase/supabase-js";
import type { Autenticacion } from "@/domain/puertos/autenticacion";

// Lo que Supabase responde ante un código equivocado o vencido.
const CODIGO_RECHAZADO = new Set(["otp_expired", "validation_failed"]);

export class AutenticacionSupabase implements Autenticacion {
  constructor(
    /** Con la sesión del usuario. */
    private readonly cliente: SupabaseClient,
    /** Con service role: el registro público está cerrado. */
    private readonly admin: SupabaseClient,
  ) {}

  async enviarCodigo(email: string): Promise<void> {
    const alta = await this.admin.auth.admin.createUser({
      email,
      email_confirm: true,
    });
    if (alta.error && alta.error.code !== "email_exists") throw alta.error;

    const { error } = await this.cliente.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false },
    });
    if (error) throw error;
  }

  async verificarCodigo(email: string, codigo: string): Promise<boolean> {
    const { error } = await this.cliente.auth.verifyOtp({
      email,
      token: codigo,
      type: "email",
    });
    if (!error) return true;
    if (CODIGO_RECHAZADO.has(error.code ?? "")) return false;
    throw error;
  }

  async cerrarSesion(): Promise<void> {
    const { error } = await this.cliente.auth.signOut({ scope: "local" });
    if (error) throw error;
  }

  async borrarCuenta(): Promise<void> {
    // getUser y no getSession: le pregunta a Auth, así el id no sale de una
    // cookie que alguien pudo haber armado.
    const { data, error } = await this.cliente.auth.getUser();
    if (error) throw error;
    // Las tablas cuelgan de auth.users con "on delete cascade", y un trigger
    // borra de Vault las claves de los brokers: se va todo junto.
    const baja = await this.admin.auth.admin.deleteUser(data.user.id);
    if (baja.error) throw baja.error;
    // El usuario ya no existe: Auth puede rechazar el cierre, pero las
    // cookies de la sesión se borran igual.
    await this.cliente.auth.signOut({ scope: "local" }).catch(() => {});
  }
}
