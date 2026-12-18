import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";
import { dinero } from "@/domain/dinero";
import type { Movimiento } from "@/domain/movimiento";
import {
  avance,
  crearPresupuesto,
  gastadoPorCategoria,
  presupuestosVigentes,
} from "@/domain/presupuesto";

const p = (categoriaId: string, mes: string, monto: number) => ({
  categoriaId,
  mes,
  montoUsd: new Decimal(monto),
});

describe("crearPresupuesto", () => {
  it.each([0, -5, 1.234])("rechaza un tope de %s", (monto) => {
    expect(() => crearPresupuesto(p("s", "2026-12", monto))).toThrow(
      RangeError,
    );
  });
});

describe("presupuestosVigentes", () => {
  it("usa el último fijado hasta ese mes, sin mirar el futuro", () => {
    const todos = [
      p("s", "2026-10", 300),
      p("s", "2026-11", 400),
      p("s", "2027-01", 999),
      p("d", "2026-12", 80),
    ];
    expect(presupuestosVigentes(todos, "2026-12")).toEqual([
      p("s", "2026-11", 400),
      p("d", "2026-12", 80),
    ]);
  });
});

describe("avance", () => {
  it.each([
    [310, 400, "saludable"],
    [171, 180, "cerca"],
    [180, 180, "cerca"],
    [96, 80, "excedido"],
  ] as const)("%s de %s está %s", (gastado, tope, estado) => {
    expect(avance(new Decimal(tope), new Decimal(gastado)).estado).toBe(estado);
  });
});

describe("gastadoPorCategoria", () => {
  it("suma solo gastos con categoría, en USD al MEP de su día", () => {
    const base = { cuentaId: "c", fecha: "2026-12-01", nota: "" };
    const movimientos: Movimiento[] = [
      {
        ...base,
        id: "1",
        tipo: "gasto",
        categoriaId: "s",
        dinero: dinero(2000, "ARS"),
        cotizacionMep: new Decimal(1000),
      },
      {
        ...base,
        id: "2",
        tipo: "gasto",
        categoriaId: "s",
        dinero: dinero(3, "USD"),
      },
      {
        ...base,
        id: "3",
        tipo: "ingreso",
        categoriaId: "s",
        dinero: dinero(50, "USD"),
      },
      { ...base, id: "4", tipo: "gasto", dinero: dinero(9, "USD") },
    ];
    expect(gastadoPorCategoria(movimientos).get("s")).toEqual(new Decimal(5));
  });
});
