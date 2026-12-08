export interface Autenticacion {
  /** Manda un código de un solo uso. Crea el usuario si no existe. */
  enviarCodigo(email: string): Promise<void>;
  /** Inicia sesión. `false` si el código es incorrecto o venció. */
  verificarCodigo(email: string, codigo: string): Promise<boolean>;
  cerrarSesion(): Promise<void>;
}
