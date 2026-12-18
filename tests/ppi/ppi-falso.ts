/**
 * Un PPI de mentira para los tests: responde con la forma que documenta la API
 * (Swagger de sandbox y doc oficial), sin salir a la red. Los datos son
 * inventados.
 */

export const CREDENCIALES = {
  apiKey: "publica-de-prueba",
  apiSecret: "privada-de-prueba",
};

export const CONFIG = {
  baseUrl: "https://ppi.example.test",
  authorizedClient: "cliente-de-prueba",
  clientKey: "client-key-de-prueba",
};

const TOKEN = "token-de-prueba";

const RESPUESTAS: Record<string, unknown> = {
  // Como lo lee la librería oficial de PPI: un objeto.
  "Account/LoginApi": {
    creationDate: "2026-12-18T12:00:00.000Z",
    expirationDate: "2026-12-18T13:00:00.000Z",
    accessToken: TOKEN,
    expires: 3600,
    refreshToken: "refresh-de-prueba",
    tokenType: "bearer",
  },
  "Account/Accounts": [{ accountNumber: "12345", name: "Ana Prueba" }],
  "Account/AvailableBalance": [
    { name: "Pesos", symbol: "$", amount: 150000.5, settlement: "INMEDIATA" },
    { name: "Pesos", symbol: "$", amount: 20000, settlement: "A-24HS" },
    { name: "Dolares", symbol: "US$", amount: 320.25, settlement: "INMEDIATA" },
    { name: "Euros", symbol: "EUR", amount: 10, settlement: "INMEDIATA" },
  ],
  "Account/BalancesAndPositions": {
    groupedAvailability: [],
    groupedInstruments: [
      {
        name: "ACCIONES",
        instruments: [
          {
            ticker: "GGAL",
            description: "Grupo Financiero Galicia",
            currency: "Pesos",
            quantity: 320,
            price: 7500,
            amount: 2400000,
          },
        ],
      },
      {
        name: "BONOS",
        instruments: [{ ticker: "AL30", price: 0.65, amount: 2925 }],
      },
    ],
  },
  "Account/Movements": [
    {
      agreementDate: "2026-11-28T10:00:00-03:00",
      settlementDate: "2026-11-28T10:00:00-03:00",
      currency: "Pesos",
      amount: 500000,
      price: 0,
      description: "Depósito de fondos",
      ticker: "",
      quantity: 0,
      balance: 500000,
    },
    {
      agreementDate: "2026-12-02T11:30:00-03:00",
      settlementDate: "2026-12-03T11:30:00-03:00",
      currency: "Pesos",
      amount: -240000,
      price: 7500,
      description: "Compra GGAL",
      ticker: "GGAL",
      quantity: 32,
      balance: 260000,
    },
    {
      agreementDate: "2026-12-02T11:30:00-03:00",
      settlementDate: "2026-12-03T11:30:00-03:00",
      currency: "Pesos",
      amount: -1200,
      price: 0,
      description: "Comisión",
      ticker: "GGAL",
      quantity: 0,
      balance: 258800,
    },
    {
      agreementDate: "2026-12-15T09:00:00-03:00",
      settlementDate: "2026-12-15T09:00:00-03:00",
      currency: "Dolares",
      amount: 45.5,
      price: 0,
      description: "Renta AL30",
      ticker: "AL30",
      quantity: 0,
      balance: 365.75,
    },
  ],
};

export interface PedidoVisto {
  ruta: string;
  parametros: Record<string, string>;
  cabeceras: Record<string, string>;
}

/**
 * Devuelve un `fetch` que contesta como PPI, y la lista de pedidos que recibió.
 * `login` cambia el status del login (p. ej. 400 para claves inválidas).
 */
export function ppiFalso({ login = 200 }: { login?: number } = {}) {
  const pedidos: PedidoVisto[] = [];
  const pedir = (async (entrada: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(entrada));
    const ruta = url.pathname.replace(/^\/api\/1\.0\//, "");
    const cabeceras = Object.fromEntries(new Headers(init?.headers));
    pedidos.push({
      ruta,
      parametros: Object.fromEntries(url.searchParams),
      cabeceras,
    });

    if (ruta === "Account/LoginApi") {
      if (login !== 200) return new Response("", { status: login });
    } else if (cabeceras.authorization !== `Bearer ${TOKEN}`) {
      return new Response("", { status: 401 });
    }
    if (!(ruta in RESPUESTAS)) return new Response("", { status: 404 });
    return Response.json(RESPUESTAS[ruta]);
  }) as typeof fetch;
  return { pedir, pedidos };
}
