import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";
import {
  dinero,
  escribirMonto,
  formatearDinero,
  leerMonto,
  sumar,
} from "@/domain/dinero";

describe("formatearDinero", () => {
  it.each([
    ["1234567.89", "$ 1.234.567,89"],
    ["0", "$ 0,00"],
    ["999", "$ 999,00"],
    ["1000", "$ 1.000,00"],
    ["-1500.5", "-$ 1.500,50"],
    ["0.005", "$ 0,01"],
    ["-0.001", "$ 0,00"],
    ["12345678901234567.89", "$ 12.345.678.901.234.567,89"],
  ])("ARS %s → %s", (monto, esperado) => {
    expect(formatearDinero(dinero(monto, "ARS"))).toBe(esperado);
  });

  it.each([
    ["24310", "USD 24.310"],
    ["24310.5", "USD 24.311"],
    ["-120", "-USD 120"],
  ])("USD %s → %s", (monto, esperado) => {
    expect(formatearDinero(dinero(monto, "USD"))).toBe(esperado);
  });

  it("permite elegir los decimales", () => {
    expect(formatearDinero(dinero("24310.5", "USD"), { decimales: 2 })).toBe(
      "USD 24.310,50",
    );
  });

  it("rechaza montos no finitos", () => {
    expect(() => formatearDinero(dinero(NaN, "ARS"))).toThrow(RangeError);
  });
});

describe("sumar", () => {
  it("no arrastra errores de punto flotante", () => {
    const total = sumar(dinero("0.1", "ARS"), dinero("0.2", "ARS"));
    expect(total.monto.toString()).toBe("0.3");
  });

  it("no mezcla monedas", () => {
    expect(() => sumar(dinero(1, "ARS"), dinero(1, "USD"))).toThrow();
  });
});

describe("leerMonto", () => {
  it.each([
    ["1.234,56", "1234.56"],
    ["1234,5", "1234.5"],
    ["3.200", "3200"],
    ["$ 3.200", "3200"],
    ["-500", "-500"],
    [" 0 ", "0"],
    ["12.345.678.901.234.567,89", "12345678901234567.89"],
  ])("lee %j como %s", (texto, esperado) => {
    expect(leerMonto(texto).toFixed()).toBe(esperado);
  });

  it.each(["", "abc", "1,2,3", "1.5e3", "--1", ","])("rechaza %j", (texto) => {
    expect(() => leerMonto(texto)).toThrow(RangeError);
  });
});

describe("escribirMonto", () => {
  it.each([
    ["1234567.5", "1.234.567,5"],
    ["-500", "-500"],
    ["0", "0"],
    ["999", "999"],
  ])("escribe %s como %s", (monto, esperado) => {
    expect(escribirMonto(new Decimal(monto))).toBe(esperado);
  });

  it("vuelve a leerse igual", () => {
    expect(leerMonto(escribirMonto(new Decimal("98765.43"))).toFixed()).toBe(
      "98765.43",
    );
  });
});
