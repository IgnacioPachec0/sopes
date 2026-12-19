import Decimal from "decimal.js";
import { describe, expect, it, vi } from "vitest";
import { archivarCuenta } from "@/application/archivar-cuenta";
import { borrarCuenta } from "@/application/borrar-cuenta";
import { calcularPatrimonio } from "@/application/calcular-patrimonio";
import { crearCuenta, crearCuentas } from "@/application/crear-cuenta";
import { editarCarga } from "@/application/editar-carga";
import { exportarMovimientos } from "@/application/exportar-movimientos";
import { pedirCodigo, verificarCodigo } from "@/application/ingreso";
import { listarCuentas } from "@/application/listar-cuentas";
import { listarMovimientos } from "@/application/listar-movimientos";
import { guardarPlantilla } from "@/application/plantillas";
import { prepararCarga } from "@/application/preparar-carga";
import { prepararInicio } from "@/application/preparar-inicio";
import { definirPresupuestos } from "@/application/presupuestos";
import { registrarCarga } from "@/application/registrar-carga";
import { registrarMovimiento } from "@/application/registrar-movimiento";
import { sincronizarBrokers } from "@/application/sincronizar-brokers";
import { prepararInversiones } from "@/application/preparar-inversiones";
import type { Cartera } from "@/domain/cartera";
import {
  CredencialesRechazadas,
  conectarBroker,
} from "@/application/conectar-broker";
import type { Credenciales, FabricaBroker } from "@/domain/puertos/broker";
import type {
  ConexionParaSincronizar,
  FotoBroker,
} from "@/domain/puertos/repositorios";
import { RegistroBrokers } from "@/infrastructure/brokers/registro";
import { dinero } from "@/domain/dinero";
import type { DatosMovimiento } from "@/domain/movimiento";
import { CotizacionNoDisponible } from "@/domain/puertos/cotizaciones";
import { BrokerEnMemoria } from "../../tests/broker-en-memoria";
import {
  CategoriasEnMemoria,
  CotizacionesEnMemoria,
  CuentasEnMemoria,
  MovimientosEnMemoria,
  PlantillasEnMemoria,
  PresupuestosEnMemoria,
} from "../../tests/repositorios-en-memoria";

const ANA = "ana@example.test";

describe("crearCuenta", () => {
  it("guarda la cuenta con su saldo inicial", async () => {
    const cuentas = new CuentasEnMemoria();
    const crear = crearCuenta({ cuentas, generarId: () => "c1" });
    await crear({
      nombre: " Caja ",
      tipo: "efectivo",
      saldo: dinero(10, "USD"),
    });
    expect(await cuentas.listar()).toEqual([
      { id: "c1", nombre: "Caja", tipo: "efectivo", saldo: dinero(10, "USD") },
    ]);
  });

  it.each([
    { nombre: "  ", saldo: dinero(0, "ARS") },
    { nombre: "x", saldo: dinero(NaN, "ARS") },
    { nombre: "x", saldo: dinero("0.001", "ARS") },
  ])("rechaza datos inválidos (%#)", async (datos) => {
    const cuentas = new CuentasEnMemoria();
    const crear = crearCuenta({ cuentas, generarId: () => "c1" });
    await expect(crear({ tipo: "banco", ...datos })).rejects.toThrow(
      RangeError,
    );
    expect(await cuentas.listar()).toEqual([]);
  });
});

describe("crearCuentas", () => {
  it("crea todas las elegidas", async () => {
    const cuentas = new CuentasEnMemoria();
    let n = 0;
    const crear = crearCuentas({ cuentas, generarId: () => `c${++n}` });
    await crear([
      { nombre: "Efectivo", tipo: "efectivo", saldo: dinero(5000, "ARS") },
      { nombre: "Dólares", tipo: "banco", saldo: dinero(0, "USD") },
    ]);
    expect((await cuentas.listar()).map((c) => c.nombre)).toEqual([
      "Efectivo",
      "Dólares",
    ]);
  });

  it("si una está mal, no crea ninguna", async () => {
    const cuentas = new CuentasEnMemoria();
    const crear = crearCuentas({ cuentas, generarId: () => "c" });
    await expect(
      crear([
        { nombre: "Efectivo", tipo: "efectivo", saldo: dinero(1, "ARS") },
        { nombre: " ", tipo: "banco", saldo: dinero(0, "USD") },
      ]),
    ).rejects.toThrow(RangeError);
    await expect(crear([])).rejects.toThrow(RangeError);
    expect(await cuentas.listar()).toEqual([]);
  });
});

describe("listarCuentas", () => {
  const caja = {
    id: "1",
    nombre: "Caja",
    tipo: "efectivo" as const,
    saldo: dinero(3000, "ARS"),
  };
  const dolares = {
    id: "2",
    nombre: "Dólares",
    tipo: "banco" as const,
    saldo: dinero(10, "USD"),
  };
  const ppi = {
    id: "3",
    nombre: "PPI",
    tipo: "inversion" as const,
    saldo: dinero(300, "USD"),
  };
  const armar = (mep?: string) =>
    listarCuentas({
      cuentas: new CuentasEnMemoria([ppi, caja, dolares]),
      cotizaciones: new CotizacionesEnMemoria(mep),
    });

  it("agrupa y suma la liquidez diaria en USD, sin el broker", async () => {
    const resumen = await armar("1500")();
    expect(resumen.liquidez).toEqual([caja, dolares]);
    expect(resumen.broker).toEqual([ppi]);
    expect(resumen.totalLiquido).toEqual(dinero(12, "USD"));
    expect(resumen.mep).toEqual(new Decimal(1500));
  });

  it("muestra las cuentas aunque no haya cotización", async () => {
    const resumen = await armar()();
    expect(resumen.liquidez).toHaveLength(2);
    expect(resumen.totalLiquido).toBeUndefined();
  });
});

describe("listarMovimientos", () => {
  const mov = (id: string, fecha: string) => ({
    id,
    cuentaId: "c",
    tipo: "gasto" as const,
    dinero: dinero(100, "ARS"),
    fecha,
    nota: "",
  });

  it("trae solo los del mes pedido, del más nuevo al más viejo", async () => {
    const movimientos = new MovimientosEnMemoria();
    for (const m of [
      mov("nov", "2026-11-30"),
      mov("d1", "2026-12-01"),
      mov("d31", "2026-12-31"),
      mov("ene", "2027-01-01"),
    ])
      await movimientos.guardar(m);
    const listar = listarMovimientos({
      movimientos,
      cuentas: new CuentasEnMemoria(),
      categorias: new CategoriasEnMemoria([{ id: "k", nombre: "Auto" }]),
      cotizaciones: new CotizacionesEnMemoria("1200"),
    });
    const resultado = await listar("2026-12");
    expect(resultado.movimientos.map((m) => m.id)).toEqual(["d31", "d1"]);
    expect(resultado.categorias).toHaveLength(1);
    expect(resultado.mep).toEqual(new Decimal(1200));
  });

  it("funciona sin cotización", async () => {
    const listar = listarMovimientos({
      movimientos: new MovimientosEnMemoria(),
      cuentas: new CuentasEnMemoria(),
      categorias: new CategoriasEnMemoria(),
      cotizaciones: new CotizacionesEnMemoria(),
    });
    expect((await listar("2026-12")).mep).toBeUndefined();
  });
});

describe("exportarMovimientos", () => {
  it("arma el CSV con toda la historia, del más viejo al más nuevo", async () => {
    const movimientos = new MovimientosEnMemoria();
    await movimientos.guardar({
      id: "g",
      tipo: "gasto",
      cuentaId: "caja",
      categoriaId: "k",
      dinero: dinero(1500, "ARS"),
      fecha: "2026-12-18",
      nota: "Café, con medialunas",
      cotizacionMep: new Decimal(1500),
    });
    await movimientos.guardar({
      id: "t",
      tipo: "transferencia",
      cuentaId: "caja",
      cuentaDestinoId: "usd",
      dinero: dinero(150000, "ARS"),
      dineroDestino: dinero(100, "USD"),
      fecha: "2020-01-02",
      nota: "",
    });
    const exportar = exportarMovimientos({
      movimientos,
      cuentas: new CuentasEnMemoria([
        {
          id: "caja",
          nombre: "Caja",
          tipo: "efectivo",
          saldo: dinero(0, "ARS"),
        },
        {
          id: "usd",
          nombre: "Dólares",
          tipo: "banco",
          saldo: dinero(0, "USD"),
        },
      ]),
      categorias: new CategoriasEnMemoria([{ id: "k", nombre: "Comida" }]),
    });

    const { nombreArchivo, contenido } = await exportar("2026-12-19");

    expect(nombreArchivo).toBe("sopes-movimientos-2026-12-19.csv");
    expect(contenido.slice(1).split("\r\n")).toEqual([
      "Fecha,Tipo,Cuenta,Categoría,Monto,Moneda,Cuenta destino,Monto destino,Moneda destino,Nota,MEP,Monto en USD",
      "2020-01-02,Transferencia,Caja,,150000.00,ARS,Dólares,100.00,USD,,,",
      '2026-12-18,Gasto,Caja,Comida,1500.00,ARS,,,,"Café, con medialunas",1500.00,1.00',
    ]);
  });

  it("con nada cargado, trae solo el encabezado", async () => {
    const exportar = exportarMovimientos({
      movimientos: new MovimientosEnMemoria(),
      cuentas: new CuentasEnMemoria(),
      categorias: new CategoriasEnMemoria(),
    });
    const { contenido } = await exportar("2026-12-19");
    expect(contenido.split("\r\n")).toHaveLength(1);
  });
});

const sinCarteras = { listar: async () => [], fotos: async () => [] };
const carteraPpi: Cartera = {
  broker: "ppi",
  posiciones: [
    {
      ticker: "AL30",
      descripcion: "Bono AL30",
      clase: "BONOS",
      cantidad: new Decimal(10),
      precio: dinero(1, "USD"),
      valuacion: dinero(10, "USD"),
    },
  ],
  saldos: [{ dinero: dinero(1000, "ARS"), plazoDias: 0 }],
  actualizadaEn: "2026-12-18T15:00:00Z",
  ultimoIntento: { resultado: "ok", terminadoEn: "2026-12-18T15:00:00Z" },
};
const sinSincronizar: Cartera = {
  broker: "otro",
  posiciones: [],
  saldos: [],
  ultimoIntento: { resultado: "error", terminadoEn: "2026-12-18T15:00:00Z" },
};

describe("prepararInversiones", () => {
  const conexion = (broker: string) => ({
    broker,
    estado: "activa" as const,
    conectadaEn: "2026-12-18T12:00:00Z",
  });

  it("arma cada broker conectado con su total y su distribución", async () => {
    const datos = await prepararInversiones({
      conexiones: { listar: async () => [conexion("ppi"), conexion("otro")] },
      carteras: {
        listar: async () => [carteraPpi, sinSincronizar],
        fotos: async () => [],
      },
      cotizaciones: new CotizacionesEnMemoria("1000"),
    })();
    const [ppi, otro] = datos.brokers;
    expect(ppi?.total).toEqual(dinero(11, "USD"));
    expect(ppi?.distribucion?.map((d) => d.clase)).toEqual(["Bonos", "Cash"]);
    expect(otro?.cartera).toBeUndefined();
    expect(otro?.total).toBeUndefined();
  });

  it("sin MEP muestra la cartera pero no el total", async () => {
    const datos = await prepararInversiones({
      conexiones: { listar: async () => [conexion("ppi")] },
      carteras: { listar: async () => [carteraPpi], fotos: async () => [] },
      cotizaciones: new CotizacionesEnMemoria(),
    })();
    expect(datos.brokers[0]?.cartera?.posiciones).toHaveLength(1);
    expect(datos.brokers[0]?.total).toBeUndefined();
  });
});

describe("prepararInicio", () => {
  const caja = {
    id: "c",
    nombre: "Caja",
    tipo: "efectivo" as const,
    saldo: dinero(2000, "ARS"),
  };
  const ppi = {
    id: "b",
    nombre: "PPI",
    tipo: "inversion" as const,
    saldo: dinero(3, "USD"),
  };

  it("separa líquido e invertido y arma 6 meses terminando en este", async () => {
    const movimientos = new MovimientosEnMemoria();
    await movimientos.guardar({
      id: "m",
      tipo: "ingreso",
      cuentaId: "c",
      dinero: dinero(1000, "ARS"),
      fecha: "2026-12-02",
      nota: "",
    });
    const inicio = await prepararInicio({
      cuentas: new CuentasEnMemoria([caja, ppi]),
      categorias: new CategoriasEnMemoria(),
      movimientos,
      presupuestos: new PresupuestosEnMemoria(),
      cotizaciones: new CotizacionesEnMemoria("1000"),
      carteras: sinCarteras,
    })("2026-12-18");
    expect(inicio.patrimonio?.total).toEqual(dinero(5, "USD"));
    expect(inicio.patrimonio?.liquido).toEqual(dinero(2, "USD"));
    expect(inicio.patrimonio?.invertido).toEqual(dinero(3, "USD"));
    const evolucion = inicio.patrimonio!.evolucion;
    expect(evolucion.map((p) => p.mes)).toEqual([
      "2026-07",
      "2026-08",
      "2026-09",
      "2026-10",
      "2026-11",
      "2026-12",
    ]);
    expect(evolucion.at(-2)?.total).toEqual(dinero(4, "USD"));
    expect(inicio.movimientosDelMes).toHaveLength(1);
  });

  it("suma la cartera sincronizada a lo invertido y al cierre de este mes", async () => {
    const inicio = await prepararInicio({
      cuentas: new CuentasEnMemoria([caja, ppi]),
      categorias: new CategoriasEnMemoria(),
      movimientos: new MovimientosEnMemoria(),
      presupuestos: new PresupuestosEnMemoria(),
      cotizaciones: new CotizacionesEnMemoria("1000"),
      carteras: {
        listar: async () => [carteraPpi, sinSincronizar],
        fotos: async () => [
          // Octubre: dos fotos, cuenta la última.
          { broker: "ppi", fecha: "2026-10-10", montos: [dinero(99, "USD")] },
          {
            broker: "ppi",
            fecha: "2026-10-31",
            montos: [dinero(7, "USD"), dinero(1000, "ARS")],
          },
        ],
      },
    })("2026-12-18");
    // 2 + 3 de cuentas, más 10 en posiciones y 1 en pesos sin invertir.
    expect(inicio.patrimonio?.total).toEqual(dinero(16, "USD"));
    expect(inicio.patrimonio?.invertido).toEqual(dinero(14, "USD"));
    expect(inicio.patrimonio?.evolucion.at(-1)?.total).toEqual(
      dinero(16, "USD"),
    );
    expect(inicio.patrimonio?.evolucion.at(-2)?.total).toEqual(
      dinero(5, "USD"),
    );
    // 5 de cuentas más la foto del 31 de octubre: 7 USD y 1 USD en pesos.
    expect(inicio.patrimonio?.evolucion.at(-3)?.total).toEqual(
      dinero(13, "USD"),
    );
  });

  it("sin cotización devuelve las cuentas, sin patrimonio", async () => {
    const inicio = await prepararInicio({
      cuentas: new CuentasEnMemoria([caja]),
      categorias: new CategoriasEnMemoria(),
      movimientos: new MovimientosEnMemoria(),
      presupuestos: new PresupuestosEnMemoria(),
      cotizaciones: new CotizacionesEnMemoria(),
      carteras: sinCarteras,
    })("2026-12-18");
    expect(inicio.cuentas).toHaveLength(1);
    expect(inicio.patrimonio).toBeUndefined();
  });
});

describe("presupuestos", () => {
  const gasto = (id: string, fecha: string, usd: number) => ({
    id,
    tipo: "gasto" as const,
    cuentaId: "c",
    categoriaId: "s",
    dinero: dinero(usd, "USD"),
    fecha,
    nota: "",
  });

  it("el Inicio muestra cuánto va de cada tope y sugiere con el mes pasado", async () => {
    const movimientos = new MovimientosEnMemoria();
    await movimientos.guardar(gasto("1", "2026-12-03", 380));
    await movimientos.guardar(gasto("2", "2026-11-10", 250));
    const inicio = await prepararInicio({
      cuentas: new CuentasEnMemoria(),
      categorias: new CategoriasEnMemoria(),
      movimientos,
      presupuestos: new PresupuestosEnMemoria([
        { categoriaId: "s", mes: "2026-10", montoUsd: new Decimal(400) },
        { categoriaId: "d", mes: "2026-12", montoUsd: new Decimal(80) },
      ]),
      cotizaciones: new CotizacionesEnMemoria(),
      carteras: sinCarteras,
    })("2026-12-18");
    expect(
      inicio.presupuestos.map((p) => [
        p.categoriaId,
        p.gastado.toNumber(),
        p.estado,
      ]),
    ).toEqual([
      ["s", 380, "cerca"],
      ["d", 0, "saludable"],
    ]);
    expect(inicio.gastadoMesPasado.get("s")?.toNumber()).toBe(250);
  });

  it("guarda solo lo que cambió y quita los que se vaciaron", async () => {
    const repo = new PresupuestosEnMemoria([
      { categoriaId: "s", mes: "2026-11", montoUsd: new Decimal(400) },
      { categoriaId: "d", mes: "2026-11", montoUsd: new Decimal(80) },
    ]);
    await definirPresupuestos({ presupuestos: repo })("2026-12", [
      { categoriaId: "s", montoUsd: new Decimal(400) },
      { categoriaId: "d" },
      { categoriaId: "a", montoUsd: new Decimal(50) },
    ]);
    expect(await repo.listarHasta("2026-12")).toEqual([
      { categoriaId: "s", mes: "2026-11", montoUsd: new Decimal(400) },
      { categoriaId: "a", mes: "2026-12", montoUsd: new Decimal(50) },
    ]);
  });

  it("con un tope inválido no guarda ninguno", async () => {
    const repo = new PresupuestosEnMemoria();
    await expect(
      definirPresupuestos({ presupuestos: repo })("2026-12", [
        { categoriaId: "s", montoUsd: new Decimal(10) },
        { categoriaId: "d", montoUsd: new Decimal(-1) },
      ]),
    ).rejects.toThrow(RangeError);
    expect(await repo.listarHasta("2026-12")).toEqual([]);
  });
});

describe("editarCarga", () => {
  const pesos = {
    id: "p",
    nombre: "Galicia",
    tipo: "banco" as const,
    saldo: dinero(0, "ARS"),
  };
  const dolares = {
    id: "u",
    nombre: "Caja USD",
    tipo: "banco" as const,
    saldo: dinero(0, "USD"),
  };
  const original = {
    id: "m",
    tipo: "gasto" as const,
    cuentaId: "p",
    categoriaId: "super",
    dinero: dinero(1500, "ARS"),
    fecha: "2026-12-10",
    nota: "",
    cotizacionMep: new Decimal(1200),
  };
  const preparar = async () => {
    const movimientos = new MovimientosEnMemoria();
    await movimientos.guardar(original);
    const editar = editarCarga({
      cuentas: new CuentasEnMemoria([pesos, dolares]),
      movimientos,
      cotizaciones: new CotizacionesEnMemoria("1500"),
    });
    return { movimientos, editar };
  };

  it("reemplaza el movimiento y conserva el dólar del día en que se anotó", async () => {
    const { movimientos, editar } = await preparar();
    await editar("m", {
      tipo: "gasto",
      cuentaId: "u",
      categoriaId: "delivery",
      monto: new Decimal(12),
      fecha: "2026-12-09",
      nota: "Pizza",
    });
    expect(await movimientos.buscar("m")).toEqual({
      ...original,
      cuentaId: "u",
      categoriaId: "delivery",
      dinero: dinero(12, "USD"),
      fecha: "2026-12-09",
      nota: "Pizza",
    });
  });

  it("puede pasar un gasto a transferencia", async () => {
    const { movimientos, editar } = await preparar();
    await editar("m", {
      tipo: "transferencia",
      cuentaId: "p",
      cuentaDestinoId: "u",
      monto: new Decimal(12000),
      montoDestino: new Decimal(10),
      fecha: "2026-12-10",
    });
    const editado = await movimientos.buscar("m");
    expect(editado?.tipo).toBe("transferencia");
    expect(
      editado && "categoriaId" in editado && editado.categoriaId,
    ).toBeFalsy();
  });

  it("no inventa un movimiento que ya no existe", async () => {
    const { editar } = await preparar();
    await expect(
      editar("otro", {
        tipo: "gasto",
        cuentaId: "p",
        categoriaId: "super",
        monto: new Decimal(1),
        fecha: "2026-12-10",
      }),
    ).rejects.toThrow("ya no existe");
  });
});

describe("guardarPlantilla", () => {
  const dolares = {
    id: "u",
    nombre: "Caja USD",
    tipo: "efectivo" as const,
    saldo: dinero(0, "USD"),
  };
  const armar = () => {
    const plantillas = new PlantillasEnMemoria();
    const guardar = guardarPlantilla({
      plantillas,
      cuentas: new CuentasEnMemoria([dolares]),
      generarId: () => "p1",
    });
    return { plantillas, guardar };
  };

  it("toma la moneda de la cuenta", async () => {
    const { plantillas, guardar } = armar();
    await guardar({
      nombre: "Netflix",
      tipo: "gasto",
      cuentaId: "u",
      categoriaId: "sus",
      montoSugerido: new Decimal("9.99"),
    });
    expect(await plantillas.listar()).toEqual([
      {
        id: "p1",
        nombre: "Netflix",
        tipo: "gasto",
        cuentaId: "u",
        moneda: "USD",
        categoriaId: "sus",
        montoSugerido: new Decimal("9.99"),
      },
    ]);
  });

  it("no guarda un atajo de una cuenta que no existe", async () => {
    const { guardar } = armar();
    await expect(
      guardar({
        nombre: "x",
        tipo: "gasto",
        cuentaId: "nada",
        categoriaId: "s",
      }),
    ).rejects.toThrow(RangeError);
  });
});

describe("archivar cuentas", () => {
  const vacia = {
    id: "v",
    nombre: "Vieja",
    tipo: "banco" as const,
    saldo: dinero(0, "ARS"),
  };
  const conPlata = {
    ...vacia,
    id: "c",
    nombre: "Caja",
    saldo: dinero(5, "USD"),
  };

  it("archiva una cuenta en cero y la saca de la carga, no del listado", async () => {
    const cuentas = new CuentasEnMemoria([vacia, conPlata]);
    await archivarCuenta({ cuentas })("v", true);
    const carga = await prepararCarga({
      cuentas,
      categorias: new CategoriasEnMemoria(),
      plantillas: new PlantillasEnMemoria([
        {
          id: "p",
          nombre: "x",
          tipo: "gasto",
          cuentaId: "v",
          moneda: "ARS",
          categoriaId: "s",
        },
      ]),
      cotizaciones: new CotizacionesEnMemoria(),
    })();
    expect(carga.cuentas.map((c) => c.id)).toEqual(["c"]);
    expect(carga.plantillas).toEqual([]);
    const resumen = await listarCuentas({
      cuentas,
      cotizaciones: new CotizacionesEnMemoria(),
    })();
    expect(resumen.liquidez.map((c) => c.id)).toEqual(["c"]);
    expect(resumen.archivadas.map((c) => c.id)).toEqual(["v"]);

    await archivarCuenta({ cuentas })("v", false);
    expect((await cuentas.listar()).every((c) => !c.archivada)).toBe(true);
  });

  it("no archiva una cuenta con plata", async () => {
    const cuentas = new CuentasEnMemoria([conPlata]);
    await expect(archivarCuenta({ cuentas })("c", true)).rejects.toThrow(
      "dejala en cero",
    );
  });

  it("no deja cargar en una cuenta archivada", async () => {
    const cuentas = new CuentasEnMemoria([{ ...vacia, archivada: true }]);
    const registrar = registrarCarga({
      cuentas,
      registrarMovimiento: async (d) => ({ ...d, id: "m" }) as never,
    });
    await expect(
      registrar({
        tipo: "gasto",
        cuentaId: "v",
        categoriaId: "s",
        monto: new Decimal(1),
        fecha: "2026-12-18",
      }),
    ).rejects.toThrow("archivada");
  });
});

describe("prepararCarga", () => {
  const caja = {
    id: "1",
    nombre: "Caja",
    tipo: "efectivo" as const,
    saldo: dinero(5000, "ARS"),
  };
  const super_ = { id: "s", nombre: "Supermercado" };
  const cafe = {
    id: "p",
    nombre: "Café",
    tipo: "gasto" as const,
    cuentaId: "1",
    moneda: "ARS" as const,
    categoriaId: "s",
  };
  const armar = (mep?: string) =>
    prepararCarga({
      cuentas: new CuentasEnMemoria([caja]),
      categorias: new CategoriasEnMemoria([super_]),
      plantillas: new PlantillasEnMemoria([cafe]),
      cotizaciones: new CotizacionesEnMemoria(mep),
    });

  it("junta cuentas, categorías y el MEP", async () => {
    expect(await armar("1500")()).toEqual({
      cuentas: [caja],
      categorias: [super_],
      plantillas: [cafe],
      mep: new Decimal(1500),
    });
  });

  it("se abre igual si todavía no hay cotización", async () => {
    expect((await armar()()).mep).toBeUndefined();
  });
});

describe("registrarCarga", () => {
  const RANGO = { desde: "2026-12-01", hasta: "2026-12-31" };
  const cuenta = (id: string, moneda: "ARS" | "USD") => ({
    id,
    nombre: id,
    tipo: "banco" as const,
    saldo: dinero(0, moneda),
  });
  const armar = () => {
    const movimientos = new MovimientosEnMemoria();
    const registrar = registrarCarga({
      cuentas: new CuentasEnMemoria([
        cuenta("pesos", "ARS"),
        cuenta("otra-pesos", "ARS"),
        cuenta("usd", "USD"),
      ]),
      registrarMovimiento: registrarMovimiento({
        movimientos,
        cotizaciones: new CotizacionesEnMemoria("1500"),
        generarId: () => "m1",
      }),
    });
    const guardado = async () => (await movimientos.listar(RANGO))[0];
    return { registrar, guardado };
  };
  const comunes = { monto: new Decimal(12), fecha: "2026-12-18" };

  it.each(["gasto", "ingreso"] as const)(
    "un %s usa la moneda de la cuenta",
    async (tipo) => {
      const { registrar, guardado } = armar();
      await registrar({ ...comunes, tipo, cuentaId: "usd", categoriaId: "s" });
      expect(await guardado()).toMatchObject({
        tipo,
        categoriaId: "s",
        dinero: dinero(12, "USD"),
        cotizacionMep: new Decimal(1500),
      });
    },
  );

  it("una compra de MEP sale en pesos y llega en dólares", async () => {
    const { registrar, guardado } = armar();
    await registrar({
      ...comunes,
      tipo: "transferencia",
      monto: new Decimal(150000),
      cuentaId: "pesos",
      cuentaDestinoId: "usd",
      montoDestino: new Decimal(100),
    });
    expect(await guardado()).toMatchObject({
      dinero: dinero(150000, "ARS"),
      dineroDestino: dinero(100, "USD"),
    });
  });

  it("en la misma moneda llega lo mismo que sale", async () => {
    const { registrar, guardado } = armar();
    await registrar({
      ...comunes,
      tipo: "transferencia",
      cuentaId: "pesos",
      cuentaDestinoId: "otra-pesos",
      montoDestino: new Decimal(999),
    });
    expect(await guardado()).toMatchObject({
      dineroDestino: dinero(12, "ARS"),
    });
  });

  it("entre monedas pide cuánto llegó", async () => {
    const { registrar } = armar();
    await expect(
      registrar({
        ...comunes,
        tipo: "transferencia",
        cuentaId: "pesos",
        cuentaDestinoId: "usd",
      }),
    ).rejects.toThrow(RangeError);
  });

  it("rechaza una cuenta que no existe", async () => {
    const { registrar } = armar();
    await expect(
      registrar({ ...comunes, tipo: "gasto", cuentaId: "x", categoriaId: "s" }),
    ).rejects.toThrow(RangeError);
  });
});

describe("registrarMovimiento", () => {
  const gasto: DatosMovimiento = {
    cuentaId: "c1",
    tipo: "gasto",
    dinero: dinero("1500", "ARS"),
    fecha: "2026-12-07",
    nota: " Café ",
  };
  const transferencia: DatosMovimiento = {
    cuentaId: "c1",
    tipo: "transferencia",
    dinero: dinero("1500", "ARS"),
    cuentaDestinoId: "c2",
    dineroDestino: dinero("1", "USD"),
    fecha: "2026-12-07",
    nota: "",
  };
  const armar = (mep?: string) => {
    const movimientos = new MovimientosEnMemoria();
    const registrar = registrarMovimiento({
      movimientos,
      cotizaciones: new CotizacionesEnMemoria(mep),
      generarId: () => "m1",
    });
    return { movimientos, registrar };
  };
  const RANGO = { desde: "2026-01-01", hasta: "2026-12-31" };

  it("guarda el movimiento con el MEP del momento", async () => {
    const { movimientos, registrar } = armar("1600");
    await registrar(gasto);
    expect(await movimientos.listar(RANGO)).toEqual([
      { ...gasto, id: "m1", nota: "Café", cotizacionMep: new Decimal(1600) },
    ]);
  });

  it("con el id del navegador, reintentar no duplica", async () => {
    const { movimientos, registrar } = armar("1600");
    const id = "6f1c1c0e-2b7a-4c1e-9a3b-0d5e8f7a6b4c";
    await registrar(gasto, id);
    await registrar(gasto, id);
    const guardados = await movimientos.listar(RANGO);
    expect(guardados.map((m) => m.id)).toEqual([id]);
  });

  it("rechaza un id que no es un UUID", async () => {
    const { movimientos, registrar } = armar("1600");
    await expect(registrar(gasto, "otra-cosa")).rejects.toThrow(RangeError);
    expect(await movimientos.listar(RANGO)).toEqual([]);
  });

  it("guarda igual si todavía no hay cotización", async () => {
    const { movimientos, registrar } = armar();
    await registrar(gasto);
    const [guardado] = await movimientos.listar(RANGO);
    expect(guardado?.cotizacionMep).toBeUndefined();
  });

  it("no esconde otros errores de la cotización", async () => {
    const movimientos = new MovimientosEnMemoria();
    const registrar = registrarMovimiento({
      movimientos,
      cotizaciones: {
        obtenerMep: async () => {
          throw new Error("sin conexión");
        },
      },
      generarId: () => "m1",
    });
    await expect(registrar(gasto)).rejects.toThrow("sin conexión");
  });

  it("guarda una transferencia entre monedas", async () => {
    const { movimientos, registrar } = armar("1600");
    await registrar(transferencia);
    expect(await movimientos.listar(RANGO)).toHaveLength(1);
  });

  it.each([
    { ...gasto, dinero: dinero(0, "ARS") },
    { ...gasto, dinero: dinero(-1, "ARS") },
    { ...gasto, dinero: dinero(NaN, "ARS") },
    { ...gasto, dinero: dinero("0.001", "ARS") },
    { ...gasto, fecha: "2026-02-30" },
    { ...gasto, fecha: "07/12/2026" },
    { ...transferencia, cuentaDestinoId: "c1" },
    { ...transferencia, dineroDestino: dinero(0, "USD") },
    { ...transferencia, dineroDestino: dinero(1, "ARS") },
  ] as DatosMovimiento[])(
    "rechaza datos inválidos sin guardar nada (%#)",
    async (datos) => {
      const { movimientos, registrar } = armar("1600");
      await expect(registrar(datos)).rejects.toThrow(RangeError);
      expect(await movimientos.listar(RANGO)).toEqual([]);
    },
  );
});

describe("calcularPatrimonio", () => {
  const conMep = (mep?: string) =>
    calcularPatrimonio({
      cuentas: new CuentasEnMemoria([
        {
          id: "1",
          nombre: "Pesos",
          tipo: "banco",
          saldo: dinero(150000, "ARS"),
        },
        {
          id: "2",
          nombre: "Dólares",
          tipo: "banco",
          saldo: dinero(200, "USD"),
        },
      ]),
      cotizaciones: new CotizacionesEnMemoria(mep),
    });

  it("convierte los pesos al MEP y suma los dólares", async () => {
    const total = await conMep("1500")();
    expect(total.moneda).toBe("USD");
    expect(total.monto.toString()).toBe("300");
  });

  it("rechaza una cotización en cero", async () => {
    await expect(conMep("0")()).rejects.toThrow(RangeError);
  });

  it("avisa si no hay cotización", async () => {
    await expect(conMep()()).rejects.toThrow(CotizacionNoDisponible);
  });
});

describe("borrarCuenta", () => {
  const armar = () => {
    const autenticacion = {
      enviarCodigo: vi.fn(async () => {}),
      verificarCodigo: vi.fn(async () => true),
      cerrarSesion: vi.fn(async () => {}),
      borrarCuenta: vi.fn(async () => {}),
    };
    return { autenticacion, borrar: borrarCuenta({ autenticacion }) };
  };

  it.each(["BORRAR", " borrar "])(
    "borra si escribió la palabra: %j",
    async (texto) => {
      const { autenticacion, borrar } = armar();
      expect(await borrar(texto)).toBe(true);
      expect(autenticacion.borrarCuenta).toHaveBeenCalledOnce();
    },
  );

  it.each(["", "borra", "sí"])(
    "no borra nada si no coincide: %j",
    async (texto) => {
      const { autenticacion, borrar } = armar();
      expect(await borrar(texto)).toBe(false);
      expect(autenticacion.borrarCuenta).not.toHaveBeenCalled();
    },
  );
});

describe("ingreso", () => {
  const armar = () => {
    const autenticacion = {
      enviarCodigo: vi.fn(async () => {}),
      verificarCodigo: vi.fn(async () => true),
      cerrarSesion: vi.fn(async () => {}),
      borrarCuenta: vi.fn(async () => {}),
    };
    const deps = { autenticacion, emailsPermitidos: [ANA] };
    return {
      autenticacion,
      pedir: pedirCodigo(deps),
      verificar: verificarCodigo(deps),
    };
  };

  it("manda el código a quien está invitado", async () => {
    const { autenticacion, pedir } = armar();
    await pedir(" Ana@Example.test ");
    expect(autenticacion.enviarCodigo).toHaveBeenCalledWith(ANA);
  });

  it("no hace nada con quien no está invitado", async () => {
    const { autenticacion, pedir, verificar } = armar();
    await pedir("otro@example.test");
    expect(await verificar("otro@example.test", "123456")).toBe(false);
    expect(autenticacion.enviarCodigo).not.toHaveBeenCalled();
    expect(autenticacion.verificarCodigo).not.toHaveBeenCalled();
  });

  it("acepta el código con espacios", async () => {
    const { autenticacion, verificar } = armar();
    expect(await verificar(ANA, " 123 456 ")).toBe(true);
    expect(autenticacion.verificarCodigo).toHaveBeenCalledWith(ANA, "123456");
  });

  it("rechaza un código mal escrito sin consultar", async () => {
    const { autenticacion, verificar } = armar();
    expect(await verificar(ANA, "abc")).toBe(false);
    expect(autenticacion.verificarCodigo).not.toHaveBeenCalled();
  });
});

describe("sincronizarBrokers", () => {
  const RANGO = { desde: "2026-12-01", hasta: "2026-12-31" };
  const conexion = (usuarioId: string, broker = "en-memoria") => ({
    usuarioId,
    broker,
    credenciales: { clave: usuarioId },
  });

  const preparar = (
    conexiones: ConexionParaSincronizar[],
    comportamiento: (usuario: string) => "ok" | "rechaza" | "explota",
  ) => {
    const guardadas: [string, string, FotoBroker][] = [];
    const fallos: [string, string, { rechazada: boolean; error: string }][] =
      [];
    const fabrica: FabricaBroker = {
      id: "en-memoria",
      nombre: "En memoria",
      campos: [{ clave: "clave", etiqueta: "Clave" }],
      crear: ({ clave = "" }) => {
        const broker = new BrokerEnMemoria();
        broker.validarCredenciales = async () =>
          comportamiento(clave) !== "rechaza";
        if (comportamiento(clave) === "explota") {
          broker.obtenerPosiciones = async () => {
            throw new TypeError("respuesta rara con datos privados");
          };
        }
        return broker;
      },
    };
    const sincronizar = sincronizarBrokers({
      brokers: new RegistroBrokers([fabrica]),
      sync: {
        conexionesActivas: async () => conexiones,
        guardar: async (u, b, foto) => void guardadas.push([u, b, foto]),
        registrarFallo: async (u, b, f) => void fallos.push([u, b, f]),
      },
    });
    return { sincronizar, guardadas, fallos };
  };

  it("guarda la foto de cada usuario con los movimientos del rango", async () => {
    const { sincronizar, guardadas } = preparar([conexion("ana")], () => "ok");
    expect(await sincronizar(RANGO)).toEqual({
      ok: 1,
      rechazadas: 0,
      errores: 0,
    });
    const [[usuario, broker, foto]] = guardadas as [
      [string, string, FotoBroker],
    ];
    expect([usuario, broker]).toEqual(["ana", "en-memoria"]);
    expect(foto.saldos).toHaveLength(1);
    expect(foto.posiciones.map((p) => p.ticker)).toEqual(["AL30"]);
    expect(foto.movimientos.map((m) => m.idExterno)).toEqual(["2"]);
  });

  it("un usuario que falla no frena a los demás, y no guarda datos del error", async () => {
    const { sincronizar, guardadas, fallos } = preparar(
      [
        conexion("ana"),
        conexion("beto"),
        conexion("caro"),
        conexion("dani", "otro"),
      ],
      (u) => (u === "ana" ? "rechaza" : u === "beto" ? "explota" : "ok"),
    );
    expect(await sincronizar(RANGO)).toEqual({
      ok: 1,
      rechazadas: 1,
      errores: 2,
    });
    expect(guardadas.map(([u]) => u)).toEqual(["caro"]);
    expect(fallos).toEqual([
      [
        "ana",
        "en-memoria",
        { rechazada: true, error: "credenciales_rechazadas" },
      ],
      ["beto", "en-memoria", { rechazada: false, error: "TypeError" }],
      ["dani", "otro", { rechazada: false, error: "broker_desconocido" }],
    ]);
  });
});

describe("conectarBroker", () => {
  const preparar = (valida: boolean | Error) => {
    const guardadas: [string, Credenciales][] = [];
    const recibidas: Credenciales[] = [];
    const fabrica: FabricaBroker = {
      id: "en-memoria",
      nombre: "En memoria",
      campos: [
        { clave: "publica", etiqueta: "Clave pública" },
        { clave: "privada", etiqueta: "Clave privada" },
      ],
      crear: (credenciales) => {
        recibidas.push(credenciales);
        const broker = new BrokerEnMemoria();
        broker.validarCredenciales = async () => {
          if (valida instanceof Error) throw valida;
          return valida;
        };
        return broker;
      },
    };
    const conectar = conectarBroker({
      brokers: new RegistroBrokers([fabrica]),
      conexiones: {
        listar: async () => [],
        guardar: async (id, c) => void guardadas.push([id, c]),
        desconectar: async () => {},
      },
    });
    return { conectar, guardadas, recibidas };
  };

  it("valida con el broker y guarda solo los campos pedidos, sin espacios", async () => {
    const { conectar, guardadas, recibidas } = preparar(true);
    await conectar("en-memoria", {
      publica: " abc ",
      privada: "xyz\n",
      otra: "no va",
    });
    const limpias = { publica: "abc", privada: "xyz" };
    expect(recibidas).toEqual([limpias]);
    expect(guardadas).toEqual([["en-memoria", limpias]]);
  });

  it("no guarda claves que el broker rechaza", async () => {
    const { conectar, guardadas } = preparar(false);
    await expect(
      conectar("en-memoria", { publica: "a", privada: "b" }),
    ).rejects.toBeInstanceOf(CredencialesRechazadas);
    expect(guardadas).toEqual([]);
  });

  it("no guarda si el broker no contesta", async () => {
    const { conectar, guardadas } = preparar(new Error("sin red"));
    await expect(
      conectar("en-memoria", { publica: "a", privada: "b" }),
    ).rejects.toThrow("sin red");
    expect(guardadas).toEqual([]);
  });

  it("pide el campo que falta por su nombre", async () => {
    const { conectar } = preparar(true);
    await expect(conectar("en-memoria", { publica: "a" })).rejects.toThrow(
      "Clave privada",
    );
  });

  it("rechaza un broker que no existe", async () => {
    const { conectar } = preparar(true);
    await expect(conectar("otro", {})).rejects.toBeInstanceOf(RangeError);
  });
});
