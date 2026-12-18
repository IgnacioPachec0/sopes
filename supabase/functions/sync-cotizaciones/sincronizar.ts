/** Lógica de la sincronización, sin APIs de Deno: se testea con Vitest. */

export interface Config {
  /** Endpoint con el formato de dolarapi.com/v1/dolares. */
  apiUrl: string;
  supabaseUrl: string;
  serviceRoleKey: string;
}

export interface FilaCotizacion {
  tipo: "mep" | "oficial" | "blue";
  compra: number;
  venta: number;
  fuente: string;
  fecha_hora: string;
}

/** "casa" de la API → tipo en la base. El MEP se llama "bolsa". */
const TIPOS: Record<string, FilaCotizacion["tipo"]> = {
  bolsa: "mep",
  oficial: "oficial",
  blue: "blue",
};

const esPositivo = (valor: unknown): valor is number =>
  typeof valor === "number" && Number.isFinite(valor) && valor > 0;

/** Se queda con las cotizaciones válidas. Sin MEP, lanza. */
export function interpretar(cuerpo: unknown, fuente: string): FilaCotizacion[] {
  if (!Array.isArray(cuerpo)) throw new Error("La API no devolvió una lista");

  const filas: FilaCotizacion[] = [];
  for (const item of cuerpo as (Record<string, unknown> | null)[]) {
    const casa = item?.casa;
    const tipo =
      typeof casa === "string" && Object.hasOwn(TIPOS, casa)
        ? TIPOS[casa]
        : undefined;
    const fecha = new Date(String(item?.fechaActualizacion));
    if (
      !tipo ||
      !esPositivo(item?.compra) ||
      !esPositivo(item?.venta) ||
      Number.isNaN(fecha.getTime())
    ) {
      continue;
    }
    filas.push({
      tipo,
      compra: item.compra,
      venta: item.venta,
      fuente,
      fecha_hora: fecha.toISOString(),
    });
  }

  if (!filas.some((fila) => fila.tipo === "mep")) {
    throw new Error("La API no devolvió un dólar MEP válido");
  }
  return filas;
}

/** Idempotente: una cotización que ya estaba se ignora. */
export async function sincronizar(
  config: Config,
  pedir: typeof fetch = fetch,
): Promise<FilaCotizacion[]> {
  const respuesta = await pedir(config.apiUrl, {
    signal: AbortSignal.timeout(10_000),
  });
  if (!respuesta.ok) {
    throw new Error(`La API de cotizaciones respondió ${respuesta.status}`);
  }
  const filas = interpretar(
    await respuesta.json(),
    new URL(config.apiUrl).hostname,
  );

  const guardado = await pedir(
    `${config.supabaseUrl}/rest/v1/cotizaciones?on_conflict=tipo,fuente,fecha_hora`,
    {
      method: "POST",
      headers: {
        apikey: config.serviceRoleKey,
        // Las claves nuevas (sb_secret_…) no son JWT y van solo en apikey.
        ...(config.serviceRoleKey.startsWith("sb_")
          ? {}
          : { authorization: `Bearer ${config.serviceRoleKey}` }),
        "content-type": "application/json",
        prefer: "resolution=ignore-duplicates,return=minimal",
      },
      body: JSON.stringify(filas),
      signal: AbortSignal.timeout(10_000),
    },
  );
  if (!guardado.ok) throw new Error(`La base respondió ${guardado.status}`);
  return filas;
}
