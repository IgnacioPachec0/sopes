import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";
import { dinero } from "@/domain/dinero";
import { efectoEnUsd, type Movimiento } from "@/domain/movimiento";

const base = { id: "m", cuentaId: "c", fecha: "2026-12-18", nota: "" };
const gasto = (m: Partial<Movimiento> = {}): Movimiento =>
  ({ ...base, tipo: "gasto", dinero: dinero(2400, "ARS"), ...m }) as Movimiento;

describe("efectoEnUsd", () => {
  it("un gasto en pesos resta al MEP del día del movimiento", () => {
    const m = gasto({ cotizacionMep: new Decimal(1200) });
    expect(efectoEnUsd(m, new Decimal(9999))).toEqual(new Decimal(-2));
  });

  it("sin MEP guardado usa el de respaldo, y sin ninguno no inventa", () => {
    expect(efectoEnUsd(gasto(), new Decimal(1200))).toEqual(new Decimal(-2));
    expect(efectoEnUsd(gasto())).toBeUndefined();
  });

  it("un ingreso en dólares suma tal cual", () => {
    const m = gasto({ tipo: "ingreso", dinero: dinero(50, "USD") });
    expect(efectoEnUsd(m)).toEqual(new Decimal(50));
  });

  it("una transferencia no cambia tu plata", () => {
    const m: Movimiento = {
      ...base,
      tipo: "transferencia",
      dinero: dinero(1200, "ARS"),
      cuentaDestinoId: "d",
      dineroDestino: dinero(1, "USD"),
    };
    expect(efectoEnUsd(m)).toEqual(new Decimal(0));
  });
});
