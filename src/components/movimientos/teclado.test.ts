import { describe, expect, it } from "vitest";
import { mostrar, type Tecla, teclear } from "@/components/movimientos/teclado";

const escribir = (teclas: Tecla[]) => teclas.reduce(teclear, "");

describe("teclear", () => {
  it("arma un monto con decimales", () => {
    expect(escribir(["1", "2", "3", "4", ",", "5", "0"])).toBe("1234,50");
  });

  it("no deja más de 2 decimales ni dos comas", () => {
    expect(escribir(["1", ",", "2", "3", "4", ","])).toBe("1,23");
  });

  it("una coma al principio escribe 0,", () => {
    expect(escribir([","])).toBe("0,");
  });

  it("no acumula ceros a la izquierda", () => {
    expect(escribir(["0", "0", "7"])).toBe("7");
  });

  it("borra de a un caracter", () => {
    expect(escribir(["1", "2", ",", "5", "borrar", "borrar"])).toBe("12");
    expect(teclear("", "borrar")).toBe("");
  });

  it("limita la parte entera a 12 dígitos", () => {
    const muchos = Array<Tecla>(15).fill("9");
    expect(escribir(muchos)).toHaveLength(12);
  });
});

describe("mostrar", () => {
  it.each([
    ["", "0"],
    ["1234567", "1.234.567"],
    ["1234,5", "1.234,5"],
    ["0,", "0,"],
  ])("%j se ve como %j", (actual, esperado) => {
    expect(mostrar(actual)).toBe(esperado);
  });
});
