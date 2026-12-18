import Decimal from "decimal.js";
import { z } from "zod";
import { dinero, type Moneda } from "@/domain/dinero";
import { fechaEnArgentina } from "@/domain/fecha";
import type {
  BrokerAdapter,
  CampoCredencial,
  Credenciales,
  FabricaBroker,
  MovimientoBroker,
  Posicion,
  RangoFechas,
  Saldo,
  TipoMovimiento,
} from "@/domain/puertos/broker";

/**
 * Adaptador de PPI (Portfolio Personal Inversiones), de solo lectura.
 * API: https://itatppi.github.io/ppi-official-api-docs/api/documentacionRest
 *
 * No usa nada de Node ni de Deno: corre igual en Next.js y en las Edge
 * Functions. Las claves llegan por constructor, nunca de variables de entorno.
 */

/** Las claves de cada usuario. Salen de "Gestión de servicio API" en PPI. */
export const CAMPOS_PPI = [
  { clave: "apiKey", etiqueta: "Clave pública" },
  { clave: "apiSecret", etiqueta: "Clave privada" },
] as const satisfies readonly CampoCredencial[];

/**
 * Configuración de la app, igual para todos los usuarios. AuthorizedClient y
 * ClientKey identifican al programa que se conecta (no a la persona) y cambian
 * entre sandbox y producción: por eso van por variables de entorno.
 */
export interface ConfigPpi {
  baseUrl: string;
  authorizedClient: string;
  clientKey: string;
}

type CredencialesPpi = Record<(typeof CAMPOS_PPI)[number]["clave"], string>;

const VERSION = "1.0";
const ESPERA_MS = 15_000;

const numero = z.coerce.number().refine(Number.isFinite);

// El Swagger muestra el token dentro de una lista y la librería oficial lo lee
// como objeto: se aceptan las dos formas.
const conToken = z.object({ accessToken: z.string().min(1) });
const esquemaToken = z
  .union([conToken, z.tuple([conToken], z.unknown())])
  .transform((t) => (Array.isArray(t) ? t[0] : t).accessToken);

const esquemaCuentas = z.array(z.object({ accountNumber: z.string().min(1) }));

const esquemaDisponible = z.object({
  name: z.string().nullish(),
  // La doc REST dice "simbol" y el Swagger, "symbol": se aceptan los dos.
  symbol: z.string().nullish(),
  simbol: z.string().nullish(),
  amount: numero,
  settlement: z.string().nullish(),
});

const esquemaInstrumento = z.object({
  ticker: z.string().min(1),
  description: z.string().nullish(),
  currency: z.string().nullish(),
  quantity: numero.nullish(),
  price: numero,
  amount: numero,
});

const esquemaTenencias = z.object({
  groupedInstruments: z
    .array(
      z.object({
        name: z.string().nullish(),
        instruments: z.array(esquemaInstrumento).nullish(),
      }),
    )
    .nullish(),
});

const esquemaMovimientos = z.array(
  z.object({
    agreementDate: z.string(),
    settlementDate: z.string().nullish(),
    currency: z.string().nullish(),
    amount: numero,
    price: numero.nullish(),
    description: z.string().nullish(),
    ticker: z.string().nullish(),
    quantity: numero.nullish(),
    balance: numero.nullish(),
  }),
);

/** PPI nombra las monedas de varias formas ("$", "Pesos", "US$", "Dolares"). */
export function monedaPpi(
  ...nombres: (string | null | undefined)[]
): Moneda | undefined {
  for (const nombre of nombres) {
    const n = (nombre ?? "").trim().toLowerCase();
    if (!n) continue;
    if (/^(\$|ars|pesos?)$/.test(n) || n.startsWith("peso")) return "ARS";
    if (/us\$|usd|d[oó]lar/.test(n)) return "USD";
  }
  return undefined;
}

/** "INMEDIATA" → 0, "A-24HS" → 1, "A-48HS" → 2. */
export function plazoPpi(settlement: string | null | undefined): number {
  const horas = /(\d+)\s*hs/i.exec(settlement ?? "");
  return horas ? Math.round(Number(horas[1]) / 24) : 0;
}

const TIPOS: [RegExp, TipoMovimiento][] = [
  [/comisi|arancel|derecho|\biva\b|impuesto/i, "comision"],
  [/renta|amortiz|dividendo|cup[oó]n/i, "renta"],
  [/compra|suscrip/i, "compra"],
  [/venta|rescate/i, "venta"],
  [/dep[oó]sito|ingreso de fondos|acreditaci/i, "deposito"],
  [/extracci|retiro|egreso de fondos/i, "extraccion"],
];

export function tipoMovimientoPpi(descripcion: string): TipoMovimiento {
  return TIPOS.find(([patron]) => patron.test(descripcion))?.[1] ?? "otro";
}

/** Fecha de Argentina. Sin zona horaria, PPI ya la manda en hora argentina. */
function fechaPpi(instante: string): string {
  return /[zZ]|[+-]\d{2}:?\d{2}$/.test(instante)
    ? fechaEnArgentina(new Date(instante))
    : instante.slice(0, 10);
}

async function huella(texto: string): Promise<string> {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(texto),
  );
  return [...new Uint8Array(bytes).slice(0, 12)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export class PpiAdapter implements BrokerAdapter {
  readonly id = "ppi";
  readonly nombre = "PPI";
  private token?: Promise<string>;

  constructor(
    private readonly config: ConfigPpi,
    private readonly credenciales: CredencialesPpi,
    private readonly pedir: typeof fetch = fetch,
  ) {}

  private url(ruta: string, parametros: Record<string, string> = {}): string {
    const url = new URL(`/api/${VERSION}/${ruta}`, this.config.baseUrl);
    for (const [clave, valor] of Object.entries(parametros)) {
      url.searchParams.set(clave, valor);
    }
    return url.toString();
  }

  private cabecerasCliente(): Record<string, string> {
    return {
      AuthorizedClient: this.config.authorizedClient,
      ClientKey: this.config.clientKey,
    };
  }

  /** El pedido de login. Devuelve la respuesta tal cual para decidir afuera. */
  private login(): Promise<Response> {
    return this.pedir(this.url("Account/LoginApi"), {
      method: "POST",
      headers: {
        ...this.cabecerasCliente(),
        ApiKey: this.credenciales.apiKey,
        ApiSecret: this.credenciales.apiSecret,
      },
      // PPI responde 411 a un POST sin largo: el cuerpo vacío lo manda en 0.
      body: "",
      signal: AbortSignal.timeout(ESPERA_MS),
    });
  }

  /** Un token por instancia: el adaptador vive lo que dura una sincronización. */
  private obtenerToken(): Promise<string> {
    this.token ??= (async () => {
      const respuesta = await this.login();
      if (!respuesta.ok) {
        throw new Error(`PPI rechazó el login (${respuesta.status})`);
      }
      return esquemaToken.parse(await respuesta.json());
    })();
    // Si falla, el próximo pedido vuelve a intentar.
    this.token.catch(() => (this.token = undefined));
    return this.token;
  }

  private async leer(
    ruta: string,
    parametros: Record<string, string> = {},
  ): Promise<unknown> {
    const respuesta = await this.pedir(this.url(ruta, parametros), {
      headers: {
        ...this.cabecerasCliente(),
        Authorization: `Bearer ${await this.obtenerToken()}`,
      },
      signal: AbortSignal.timeout(ESPERA_MS),
    });
    if (!respuesta.ok) {
      throw new Error(`PPI respondió ${respuesta.status} en ${ruta}`);
    }
    return respuesta.json();
  }

  private async cuentas(): Promise<string[]> {
    const cuentas = esquemaCuentas.parse(await this.leer("Account/Accounts"));
    return cuentas.map((c) => c.accountNumber);
  }

  async validarCredenciales(): Promise<boolean> {
    const respuesta = await this.login();
    // PPI contesta 400 a claves inválidas; 401 y 403 también son un "no".
    if ([400, 401, 403].includes(respuesta.status)) return false;
    if (!respuesta.ok) {
      throw new Error(`PPI no pudo validar las claves (${respuesta.status})`);
    }
    this.token = Promise.resolve(esquemaToken.parse(await respuesta.json()));
    return true;
  }

  async obtenerSaldos(): Promise<Saldo[]> {
    const saldos: Saldo[] = [];
    for (const cuenta of await this.cuentas()) {
      const disponibles = z.array(esquemaDisponible).parse(
        await this.leer("Account/AvailableBalance", {
          accountNumber: cuenta,
        }),
      );
      for (const d of disponibles) {
        const moneda = monedaPpi(d.symbol ?? d.simbol, d.name);
        // Una moneda que Sopes no maneja (p. ej. euros) no entra al patrimonio.
        if (!moneda) continue;
        saldos.push({
          dinero: dinero(new Decimal(d.amount), moneda),
          plazoDias: plazoPpi(d.settlement),
        });
      }
    }
    return saldos;
  }

  async obtenerPosiciones(): Promise<Posicion[]> {
    const posiciones: Posicion[] = [];
    for (const cuenta of await this.cuentas()) {
      const crudo = await this.leer("Account/BalancesAndPositions", {
        accountNumber: cuenta,
      });
      // La doc la muestra como objeto; por las dudas se acepta envuelta en lista.
      const { groupedInstruments } = esquemaTenencias.parse(
        Array.isArray(crudo) ? (crudo[0] ?? {}) : crudo,
      );
      for (const grupo of groupedInstruments ?? []) {
        for (const i of grupo.instruments ?? []) {
          // TODO(fase 4): confirmar con una respuesta real la moneda de cada
          // instrumento y si los bonos vienen cada 100 VN.
          const moneda = monedaPpi(i.currency) ?? "ARS";
          const precio = new Decimal(i.price);
          const valuacion = new Decimal(i.amount);
          const cantidad =
            i.quantity != null
              ? new Decimal(i.quantity)
              : precio.isZero()
                ? new Decimal(0)
                : valuacion.div(precio);
          posiciones.push({
            ticker: i.ticker,
            descripcion: i.description ?? i.ticker,
            ...(grupo.name ? { clase: grupo.name } : {}),
            cantidad,
            precio: dinero(precio, moneda),
            valuacion: dinero(valuacion, moneda),
          });
        }
      }
    }
    return posiciones;
  }

  async obtenerMovimientos({
    desde,
    hasta,
  }: RangoFechas): Promise<MovimientoBroker[]> {
    const movimientos: MovimientoBroker[] = [];
    for (const cuenta of await this.cuentas()) {
      const filas = esquemaMovimientos.parse(
        await this.leer("Account/Movements", {
          accountNumber: cuenta,
          dateFrom: `${desde}T00:00:00`,
          dateTo: `${hasta}T23:59:59`,
        }),
      );
      // PPI no da un id: se arma con todo el contenido de la fila. Si dos filas
      // son idénticas, el orden en que llegan las distingue.
      const vistas = new Map<string, number>();
      for (const f of filas) {
        const fecha = fechaPpi(f.agreementDate);
        const moneda = monedaPpi(f.currency);
        if (fecha < desde || fecha > hasta || !moneda) continue;

        const base = await huella(
          JSON.stringify([
            cuenta,
            f.agreementDate,
            f.settlementDate,
            f.ticker,
            f.currency,
            f.amount,
            f.quantity,
            f.price,
            f.balance,
            f.description,
          ]),
        );
        const repetida = vistas.get(base) ?? 0;
        vistas.set(base, repetida + 1);

        const descripcion = f.description?.trim() || "Movimiento de PPI";
        movimientos.push({
          idExterno: repetida ? `${base}-${repetida}` : base,
          fecha,
          tipo: tipoMovimientoPpi(descripcion),
          descripcion,
          ...(f.ticker ? { ticker: f.ticker } : {}),
          ...(f.quantity != null ? { cantidad: new Decimal(f.quantity) } : {}),
          monto: new Decimal(f.amount),
          moneda,
        });
      }
    }
    return movimientos;
  }
}

/** Arma un PpiAdapter por usuario, con la configuración de la app. */
export function fabricaPpi(
  config: ConfigPpi,
  pedir: typeof fetch = fetch,
): FabricaBroker {
  return {
    id: "ppi",
    nombre: "PPI",
    campos: CAMPOS_PPI,
    crear: (credenciales: Credenciales) => {
      const faltan = CAMPOS_PPI.filter(({ clave }) => !credenciales[clave]);
      if (faltan.length) {
        throw new RangeError(
          `Faltan credenciales de PPI: ${faltan.map((c) => c.clave).join(", ")}`,
        );
      }
      return new PpiAdapter(config, credenciales as CredencialesPpi, pedir);
    },
  };
}
