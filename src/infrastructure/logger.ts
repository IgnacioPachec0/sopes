type Datos = Record<string, unknown>;
type Nivel = "info" | "warn" | "error";

function serializar(_clave: string, valor: unknown): unknown {
  if (valor instanceof Error) {
    return { nombre: valor.name, mensaje: valor.message, stack: valor.stack };
  }
  return valor;
}

/** Un evento JSON por línea, a stdout. No loguear credenciales ni montos. */
function emitir(nivel: Nivel, evento: string, datos: Datos = {}): void {
  console.log(
    JSON.stringify(
      { ...datos, ts: new Date().toISOString(), nivel, evento },
      serializar,
    ),
  );
}

export const logger = {
  info: (evento: string, datos?: Datos) => emitir("info", evento, datos),
  warn: (evento: string, datos?: Datos) => emitir("warn", evento, datos),
  error: (evento: string, datos?: Datos) => emitir("error", evento, datos),
};
