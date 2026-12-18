import { describe, expect, it } from "vitest";
import { esFechaValida, fechaEnArgentina } from "@/domain/fecha";

describe("fechaEnArgentina", () => {
  it("usa el día de Argentina aunque en UTC ya sea mañana", () => {
    // 23:30 en Buenos Aires es 02:30 del día siguiente en UTC.
    expect(fechaEnArgentina(new Date("2026-12-19T02:30:00Z"))).toBe(
      "2026-12-18",
    );
  });

  it("cambia de día a la medianoche de Argentina", () => {
    expect(fechaEnArgentina(new Date("2026-12-19T03:00:00Z"))).toBe(
      "2026-12-19",
    );
  });

  it("devuelve una fecha válida", () => {
    expect(esFechaValida(fechaEnArgentina(new Date()))).toBe(true);
  });
});
