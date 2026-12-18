import { type Config, sincronizar } from "./sincronizar.ts";

/** Un evento JSON por línea. Nunca loguear claves. */
function log(nivel: string, evento: string, datos: object = {}) {
  console.log(
    JSON.stringify({ ...datos, ts: new Date().toISOString(), nivel, evento }),
  );
}

function variable(nombre: string): string {
  const valor = Deno.env.get(nombre);
  if (!valor) throw new Error(`Falta la variable ${nombre}`);
  return valor;
}

// Se lee al arrancar: si falta algo, la función no levanta.
const cronSecret = variable("CRON_SECRET");
const config: Config = {
  apiUrl: variable("COTIZACIONES_API_URL"),
  // Estas dos las pone Supabase.
  supabaseUrl: variable("SUPABASE_URL"),
  serviceRoleKey: variable("SUPABASE_SERVICE_ROLE_KEY"),
};

async function huella(texto: string): Promise<Uint8Array> {
  const bytes = new TextEncoder().encode(texto);
  return new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
}

/** Compara en tiempo constante, para no filtrar la clave por demora. */
async function esClaveValida(recibida: string): Promise<boolean> {
  const [a, b] = await Promise.all([huella(recibida), huella(cronSecret)]);
  return a.reduce((dif, byte, i) => dif | (byte ^ b[i]), 0) === 0;
}

Deno.serve(async (pedido) => {
  if (pedido.method !== "POST") return new Response(null, { status: 405 });
  if (!(await esClaveValida(pedido.headers.get("x-cron-secret") ?? ""))) {
    return new Response(null, { status: 401 });
  }

  try {
    const filas = await sincronizar(config);
    log("info", "cotizaciones_sincronizadas", { cantidad: filas.length });
    return Response.json({ cantidad: filas.length });
  } catch (error) {
    log("error", "cotizaciones_fallaron", { mensaje: String(error) });
    return new Response(null, { status: 502 });
  }
});
