import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";
import { dinero } from "@/domain/dinero";
import { efectoEn, type Movimiento } from "@/domain/movimiento";

const base = { id: "m", cuentaId: "c", fecha: "2026-12-18", nota: "" };
const gasto = (m: Partial<Movimiento> = {}): Movimiento =>
  ({ ...base, tipo: "gasto", dinero: dinero(2400, "ARS"), ...m }) as Movimiento;

describe("efectoEn", () => {
  it("un gasto en pesos resta al MEP del día del movimiento", () => {
    const m = gasto({ cotizacionMep: new Decimal(1200) });
    expect(efectoEn("USD", m, new Decimal(9999))).toEqual(new Decimal(-2));
  });

  it("sin MEP guardado usa el de respaldo, y sin ninguno no inventa", () => {
    expect(efectoEn("USD", gasto(), new Decimal(1200))).toEqual(
      new Decimal(-2),
    );
    expect(efectoEn("USD", gasto())).toBeUndefined();
  });

  it("un ingreso en dólares suma tal cual", () => {
    const m = gasto({ tipo: "ingreso", dinero: dinero(50, "USD") });
    expect(efectoEn("USD", m)).toEqual(new Decimal(50));
  });

  it("en pesos: los pesos tal cual y los dólares al MEP", () => {
    expect(efectoEn("ARS", gasto())).toEqual(new Decimal(-2400));
    const ingreso = gasto({
      tipo: "ingreso",
      dinero: dinero(2, "USD"),
      cotizacionMep: new Decimal(1200),
    });
    expect(efectoEn("ARS", ingreso)).toEqual(new Decimal(2400));
  });

  it("una transferencia no cambia tu plata", () => {
    const m: Movimiento = {
      ...base,
      tipo: "transferencia",
      dinero: dinero(1200, "ARS"),
      cuentaDestinoId: "d",
      dineroDestino: dinero(1, "USD"),
    };
    expect(efectoEn("ARS", m)).toEqual(new Decimal(0));
  });
});
