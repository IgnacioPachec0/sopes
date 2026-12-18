import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";
import {
  type Cartera,
  carterasAlCierre,
  distribucionPorClase,
  nombreDeClase,
  totalCarteraUsd,
} from "@/domain/cartera";
import { dinero } from "@/domain/dinero";

const posicion = (ticker: string, clase: string, usd: number) => ({
  ticker,
  descripcion: ticker,
  clase,
  cantidad: new Decimal(1),
  precio: dinero(usd, "USD"),
  valuacion: dinero(usd, "USD"),
});

const cartera: Cartera = {
  broker: "ppi",
  posiciones: [
    posicion("GGAL", "ACCIONES", 20),
    posicion("SPY", "CEDEARS", 50),
    posicion("AAPL", "CEDEARS", 10),
  ],
  saldos: [
    { dinero: dinero(20000, "ARS"), plazoDias: 0 },
    { dinero: dinero(-5, "USD"), plazoDias: 2 },
  ],
};
const MEP = new Decimal(1000);

describe("cartera", () => {
  it("suma posiciones y plata sin invertir en USD", () => {
    // 80 en posiciones, 20 en pesos y -5 a liquidar.
    expect(totalCarteraUsd(cartera, MEP)).toEqual(dinero(95, "USD"));
  });

  it("reparte por tipo de activo, de mayor a menor, con Cash al final", () => {
    const d = distribucionPorClase(cartera, MEP);
    expect(d.map((c) => [c.clase, c.usd.toNumber()])).toEqual([
      ["CEDEARs", 60],
      ["Acciones AR", 20],
      ["Cash", 15],
    ]);
    expect(d.reduce((t, c) => t + c.proporcion, 0)).toBeCloseTo(1);
  });

  it("deja afuera el Cash en negativo", () => {
    const d = distribucionPorClase(
      { ...cartera, saldos: [{ dinero: dinero(-1, "USD"), plazoDias: 0 }] },
      MEP,
    );
    expect(d.map((c) => c.clase)).toEqual(["CEDEARs", "Acciones AR"]);
  });

  it.each([
    ["CEDEARS", "CEDEARs"],
    ["ACCIONES", "Acciones AR"],
    ["BONOS", "Bonos"],
    ["Títulos Públicos", "Bonos"],
    ["OBLIGACIONES NEGOCIABLES", "ONs"],
    ["FCI", "FCI"],
    ["FUTUROS", "Futuros"],
    ["", "Otros"],
    [undefined, "Otros"],
  ])("%s se muestra como %s", (clase, nombre) => {
    expect(nombreDeClase(clase)).toBe(nombre);
  });
});

describe("carterasAlCierre", () => {
  const foto = (broker: string, fecha: string, usd: number) => ({
    broker,
    fecha,
    montos: [dinero(usd, "USD")],
  });

  it("toma la última foto de cada broker dentro del período", () => {
    const fotos = [
      foto("ppi", "2026-11-05", 1),
      foto("ppi", "2026-11-28", 2),
      foto("otro", "2026-11-10", 3),
      foto("ppi", "2026-12-01", 4),
      foto("viejo", "2026-10-30", 5),
    ];
    expect(
      carterasAlCierre(fotos, { desde: "2026-11-01", hasta: "2026-11-30" }),
    ).toEqual([dinero(2, "USD"), dinero(3, "USD")]);
  });
});
