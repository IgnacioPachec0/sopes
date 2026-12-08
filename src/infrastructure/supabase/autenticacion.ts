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
}
