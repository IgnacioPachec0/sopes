import { describe, expect, it } from "vitest";
import { aCsv } from "@/domain/csv";

const sinBom = (csv: string) => csv.slice(1);

describe("aCsv", () => {
  it("empieza con BOM y separa filas con CRLF", () => {
    const csv = aCsv([
      ["Fecha", "Nota"],
      ["2026-12-18", "Café"],
    ]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(sinBom(csv)).toBe("Fecha,Nota\r\n2026-12-18,Café");
  });

  it("pone entre comillas lo que tiene comas, comillas o saltos", () => {
    expect(sinBom(aCsv([["a,b", 'dijo "hola"', "dos\nlíneas"]]))).toBe(
      '"a,b","dijo ""hola""","dos\nlíneas"',
    );
  });

  it.each(["=1+1", "+54 11", "-2", "@SUMA(A1)", "\tx"])(
    "neutraliza lo que Excel tomaría como fórmula: %j",
    (valor) => {
      expect(sinBom(aCsv([[valor]]))).toBe(`'${valor}`);
    },
  );

  it("deja vacías las celdas vacías", () => {
    expect(sinBom(aCsv([["", "x", ""]]))).toBe(",x,");
  });
});
