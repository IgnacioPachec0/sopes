import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";
import { calcularPatrimonio } from "@/application/calcular-patrimonio";
import { registrarMovimiento } from "@/application/registrar-movimiento";
import { sincronizarMovimientos } from "@/application/sincronizar-movimientos";
import { dinero } from "@/domain/dinero";
import type { Movimiento } from "@/domain/movimiento";
import { BrokerEnMemoria } from "../../tests/broker-en-memoria";

describe("registrarMovimiento", () => {
  const datos: Omit<Movimiento, "id"> = {
    cuentaId: "c1",
    tipo: "gasto",
    dinero: dinero("1500", "ARS"),
    fecha: "2026-12-07",
    descripcion: " Café ",
  };
  const armar = () => {
    const guardados: Movimiento[] = [];
    const registrar = registrarMovimiento({
      movimientos: { guardar: async (m) => void guardados.push(m) },
      generarId: () => "m1",
    });
    return { guardados, registrar };
  };

  it("guarda el movimiento", async () => {
    const { guardados, registrar } = armar();
    await registrar(datos);
    expect(guardados).toEqual([{ ...datos, id: "m1", descripcion: "Café" }]);
  });

  it.each([
    { dinero: dinero(0, "ARS") },
    { dinero: dinero(-1, "ARS") },
    { dinero: dinero(NaN, "ARS") },
    { fecha: "2026-02-30" },
    { fecha: "07/12/2026" },
  ])("rechaza datos inválidos sin guardar nada (%#)", async (cambio) => {
    const { guardados, registrar } = armar();
    await expect(registrar({ ...datos, ...cambio })).rejects.toThrow(
      RangeError,
    );
    expect(guardados).toEqual([]);
  });
});

describe("calcularPatrimonio", () => {
  const conMep = (mep: string) =>
    calcularPatrimonio({
      cuentas: {
        listar: async () => [
          { id: "1", nombre: "Pesos", saldo: dinero("150000", "ARS") },
          { id: "2", nombre: "Dólares", saldo: dinero("200", "USD") },
        ],
      },
      cotizaciones: { obtenerMep: async () => new Decimal(mep) },
    });

  it("convierte los pesos al MEP y suma los dólares", async () => {
    const total = await conMep("1500")();
    expect(total.moneda).toBe("USD");
    expect(total.monto.toString()).toBe("300");
  });

  it("rechaza una cotización en cero", async () => {
    await expect(conMep("0")()).rejects.toThrow(RangeError);
  });
});

describe("sincronizarMovimientos", () => {
  it("guarda los movimientos del broker bajo su id", async () => {
    const llamadas: [string, string[]][] = [];
    const sincronizar = sincronizarMovimientos({
      broker: new BrokerEnMemoria(),
      movimientos: {
        guardarTodos: async (id, ms) =>
          void llamadas.push([id, ms.map((m) => m.idExterno)]),
      },
    });
    const cantidad = await sincronizar({
      desde: "2026-12-01",
      hasta: "2026-12-31",
    });
    expect(cantidad).toBe(1);
    expect(llamadas).toEqual([["en-memoria", ["2"]]]);
  });
});
