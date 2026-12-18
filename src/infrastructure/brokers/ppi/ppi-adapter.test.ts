import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";
import { dinero } from "@/domain/dinero";
import {
  fabricaPpi,
  monedaPpi,
  plazoPpi,
  tipoMovimientoPpi,
} from "@/infrastructure/brokers/ppi/ppi-adapter";
import { contratoBroker } from "../../../../tests/contrato-broker";
import {
  CONFIG,
  CREDENCIALES,
  ppiFalso,
} from "../../../../tests/ppi/ppi-falso";

const crear = (opciones?: { login?: number }) => {
  const falso = ppiFalso(opciones);
  return {
    ...falso,
    broker: fabricaPpi(CONFIG, falso.pedir).crear(CREDENCIALES),
  };
};

contratoBroker("PPI", () => crear().broker, {
  desde: "2026-12-01",
  hasta: "2026-12-31",
});

describe("PpiAdapter", () => {
  it("se loguea con las cuatro claves y después usa el token", async () => {
    const { broker, pedidos } = crear();
    await broker.obtenerSaldos();
    const [login, cuentas] = pedidos;
    expect(login).toMatchObject({
      ruta: "Account/LoginApi",
      cabeceras: {
        apikey: "publica-de-prueba",
        apisecret: "privada-de-prueba",
        authorizedclient: "cliente-de-prueba",
        clientkey: "client-key-de-prueba",
      },
    });
    expect(cuentas?.cabeceras.authorization).toBe("Bearer token-de-prueba");
    expect(cuentas?.cabeceras.apisecret).toBeUndefined();
    expect(pedidos.filter((p) => p.ruta === "Account/LoginApi")).toHaveLength(
      1,
    );
  });

  it("acepta el token envuelto en una lista, como lo muestra el Swagger", async () => {
    const pedir = (async () =>
      Response.json([{ accessToken: "t" }])) as unknown as typeof fetch;
    const broker = fabricaPpi(CONFIG, pedir).crear(CREDENCIALES);
    expect(await broker.validarCredenciales()).toBe(true);
  });

  it.each([400, 401, 403])(
    "toma un %i al loguear como claves inválidas",
    async (status) => {
      expect(await crear({ login: status }).broker.validarCredenciales()).toBe(
        false,
      );
    },
  );

  it("lanza si PPI está caído, para no confundirlo con claves malas", async () => {
    await expect(
      crear({ login: 503 }).broker.validarCredenciales(),
    ).rejects.toThrow("503");
  });

  it("pide las claves que faltan por nombre, sin mostrar valores", () => {
    expect(() =>
      fabricaPpi(CONFIG).crear({ ...CREDENCIALES, apiSecret: "" }),
    ).toThrow("apiSecret");
  });

  it("devuelve los saldos por moneda y plazo, sin monedas desconocidas", async () => {
    expect(await crear().broker.obtenerSaldos()).toEqual([
      { dinero: dinero("150000.5", "ARS"), plazoDias: 0 },
      { dinero: dinero(20000, "ARS"), plazoDias: 1 },
      { dinero: dinero("320.25", "USD"), plazoDias: 0 },
    ]);
  });

  it("devuelve las posiciones, y deduce la cantidad si falta", async () => {
    const [ggal, al30] = await crear().broker.obtenerPosiciones();
    expect(ggal).toEqual({
      ticker: "GGAL",
      descripcion: "Grupo Financiero Galicia",
      clase: "ACCIONES",
      cantidad: new Decimal(320),
      precio: dinero(7500, "ARS"),
      valuacion: dinero(2400000, "ARS"),
    });
    expect(al30?.cantidad.toNumber()).toBe(4500);
    expect(al30?.descripcion).toBe("AL30");
  });

  it("filtra por fecha de Argentina y clasifica los movimientos", async () => {
    const { broker, pedidos } = crear();
    const movimientos = await broker.obtenerMovimientos({
      desde: "2026-12-01",
      hasta: "2026-12-31",
    });
    expect(movimientos.map((m) => [m.fecha, m.tipo, m.moneda])).toEqual([
      ["2026-12-02", "compra", "ARS"],
      ["2026-12-02", "comision", "ARS"],
      ["2026-12-15", "renta", "USD"],
    ]);
    expect(pedidos.at(-1)?.parametros).toEqual({
      accountNumber: "12345",
      dateFrom: "2026-12-01T00:00:00",
      dateTo: "2026-12-31T23:59:59",
    });
  });
});

describe("traducciones de PPI", () => {
  it.each([
    ["$", "ARS"],
    ["Pesos", "ARS"],
    ["US$", "USD"],
    ["Dolares", "USD"],
    ["Dólares MEP", "USD"],
    ["EUR", undefined],
  ])("%s es %s", (nombre, moneda) => {
    expect(monedaPpi(nombre)).toBe(moneda);
  });

  it.each([
    ["INMEDIATA", 0],
    ["A-24HS", 1],
    ["A-48HS", 2],
    ["A-72HS", 3],
  ])("%s son %i días", (plazo, dias) => {
    expect(plazoPpi(plazo)).toBe(dias);
  });

  it.each([
    ["Compra GGAL", "compra"],
    ["Venta AL30", "venta"],
    ["Renta y amortización GD30", "renta"],
    ["Dividendo en efectivo", "renta"],
    ["Comisión", "comision"],
    ["Depósito de fondos", "deposito"],
    ["Extracción de fondos", "extraccion"],
    ["Algo raro", "otro"],
  ])("%s es %s", (descripcion, tipo) => {
    expect(tipoMovimientoPpi(descripcion)).toBe(tipo);
  });
});
