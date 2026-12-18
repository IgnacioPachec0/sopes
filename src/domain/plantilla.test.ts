import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";
import { crearPlantilla, type Plantilla } from "@/domain/plantilla";

const base: Plantilla = {
  id: "p",
  nombre: " Café ",
  tipo: "gasto",
  cuentaId: "c",
  moneda: "ARS",
  categoriaId: "s",
};

describe("crearPlantilla", () => {
  it("limpia el nombre y acepta no tener monto", () => {
    expect(crearPlantilla(base)).toEqual({ ...base, nombre: "Café" });
  });

  it.each([
    { nombre: "  " },
    { nombre: "x".repeat(41) },
    { montoSugerido: new Decimal(0) },
    { montoSugerido: new Decimal("1.234") },
  ])("rechaza %o", (cambio) => {
    expect(() => crearPlantilla({ ...base, ...cambio })).toThrow(RangeError);
  });
});
