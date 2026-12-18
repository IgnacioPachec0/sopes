// Worker: cada 15 minutos en horario de mercado trae saldos, posiciones y
// movimientos de cada broker conectado. Reusa el código de la app (src/) con el
// import map de deno.json: el adaptador de PPI es el mismo que valida las claves.
import { sincronizarBrokers } from "@/application/sincronizar-brokers";
import { fechaEnArgentina } from "@/domain/fecha";
import { fabricaPpi } from "@/infrastructure/brokers/ppi/ppi-adapter";
import { RegistroBrokers } from "@/infrastructure/brokers/registro";
import { SyncBrokersSupabase } from "@/infrastructure/supabase/sync-brokers";

/** Un evento JSON por línea. Nunca loguear claves ni montos. */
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
const sincronizar = sincronizarBrokers({
  // Sumar un broker = su fábrica acá y en container.ts.
  brokers: new RegistroBrokers([
    fabricaPpi({
      baseUrl: variable("PPI_API_BASE_URL"),
      authorizedClient: variable("PPI_AUTHORIZED_CLIENT"),
      clientKey: variable("PPI_CLIENT_KEY"),
    }),
  ]),
  // Estas dos las pone Supabase.
  sync: new SyncBrokersSupabase({
    supabaseUrl: variable("SUPABASE_URL"),
    serviceRoleKey: variable("SUPABASE_SERVICE_ROLE_KEY"),
  }),
  avisar: (evento, datos) => log("warn", evento, datos),
});

/** Los movimientos de los últimos 30 días: cubre feriados y corridas caídas. */
function ultimos30Dias() {
  const ahora = Date.now();
  return {
    desde: fechaEnArgentina(new Date(ahora - 30 * 24 * 60 * 60 * 1000)),
    hasta: fechaEnArgentina(new Date(ahora)),
  };
}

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
    const resultado = await sincronizar(ultimos30Dias());
    log("info", "brokers_sincronizados", resultado);
    return Response.json(resultado);
  } catch (error) {
    log("error", "sync_brokers_fallo", {
      tipo: error instanceof Error ? error.name : typeof error,
    });
    return new Response(null, { status: 502 });
  }
});
