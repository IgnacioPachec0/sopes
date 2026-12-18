import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";
import { dinero } from "@/domain/dinero";
import { aOtraMoneda, patrimonioEnUsd } from "@/domain/patrimonio";

const MEP = new Decimal(1185);

describe("aOtraMoneda", () => {
  it("pasa pesos a dólares y dólares a pesos", () => {
    expect(aOtraMoneda(dinero(2370, "ARS"), MEP)).toEqual(dinero(2, "USD"));
    expect(aOtraMoneda(dinero(2, "USD"), MEP)).toEqual(dinero(2370, "ARS"));
  });

  it("respeta el signo de un saldo negativo", () => {
    expect(aOtraMoneda(dinero(-1185, "ARS"), MEP)).toEqual(dinero(-1, "USD"));
  });

  it("rechaza una cotización en cero", () => {
    expect(() => aOtraMoneda(dinero(1, "USD"), new Decimal(0))).toThrow(
      RangeError,
    );
  });
});

describe("patrimonioEnUsd", () => {
  it("suma pesos y dólares en dólares", () => {
    expect(
      patrimonioEnUsd([dinero(2370, "ARS"), dinero(3, "USD")], MEP),
    ).toEqual(dinero(5, "USD"));
  });

  it("sin cuentas da cero", () => {
    expect(patrimonioEnUsd([], MEP)).toEqual(dinero(0, "USD"));
  });
});
