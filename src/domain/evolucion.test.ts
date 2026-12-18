import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";
import type { Cuenta } from "@/domain/cuenta";
import { dinero } from "@/domain/dinero";
import { patrimonioPorMes, resumenDelMes } from "@/domain/evolucion";
import type { Movimiento } from "@/domain/movimiento";

const MEP = new Decimal(1000);
const pesos: Cuenta = {
  id: "p",
  nombre: "Galicia",
  tipo: "banco",
  saldo: dinero(300000, "ARS"),
};
const dolares: Cuenta = {
  id: "u",
  nombre: "Caja USD",
  tipo: "banco",
  saldo: dinero(500, "USD"),
};
const base = { nota: "", cuentaId: "p" };

const movimientos: Movimiento[] = [
  {
    ...base,
    id: "1",
    tipo: "ingreso",
    dinero: dinero(200000, "ARS"),
    fecha: "2026-12-01",
  },
  {
    ...base,
    id: "2",
    tipo: "gasto",
    dinero: dinero(50000, "ARS"),
    fecha: "2026-12-10",
  },
  {
    ...base,
    id: "3",
    tipo: "transferencia",
    dinero: dinero(100000, "ARS"),
    cuentaDestinoId: "u",
    dineroDestino: dinero(100, "USD"),
    fecha: "2026-11-20",
  },
];

describe("patrimonioPorMes", () => {
  it("deshace los movimientos posteriores a cada cierre", () => {
    const serie = patrimonioPorMes(
      [pesos, dolares],
      movimientos,
      ["2026-10", "2026-11", "2026-12"],
      MEP,
    );
    // Hoy: 300 + 500 = 800. Antes de diciembre: sin el ingreso ni el gasto,
    // 150 + 500 = 650. Antes de la transferencia de noviembre: lo mismo,
    // porque solo cambió de cuenta.
    expect(serie.map((p) => p.total.monto.toNumber())).toEqual([650, 650, 800]);
  });
});

describe("resumenDelMes", () => {
  it("suma ingresos y gastos, sin transferencias, y calcula el ahorro", () => {
    const r = resumenDelMes(movimientos, "USD", MEP);
    expect(r.ingresos).toEqual(new Decimal(200));
    expect(r.gastos).toEqual(new Decimal(50));
    expect(r.ahorro).toEqual(new Decimal(0.75));
  });

  it("sin ingresos no inventa un ahorro", () => {
    expect(resumenDelMes([], "ARS").ahorro).toBeUndefined();
  });
});
