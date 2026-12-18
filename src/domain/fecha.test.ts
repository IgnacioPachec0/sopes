import { describe, expect, it } from "vitest";
import {
  esFechaValida,
  esMesValido,
  fechaEnArgentina,
  moverMes,
  nombreDelDia,
  nombreDelMes,
  rangoDelMes,
} from "@/domain/fecha";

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

describe("meses", () => {
  it("valida YYYY-MM", () => {
    expect(esMesValido("2026-12")).toBe(true);
    expect(esMesValido("2026-13")).toBe(false);
    expect(esMesValido("2026-1")).toBe(false);
  });

  it("da el rango del mes, con febrero bisiesto", () => {
    expect(rangoDelMes("2026-12")).toEqual({
      desde: "2026-12-01",
      hasta: "2026-12-31",
    });
    expect(rangoDelMes("2028-02")).toEqual({
      desde: "2028-02-01",
      hasta: "2028-02-29",
    });
  });

  it("se mueve entre meses cruzando el año", () => {
    expect(moverMes("2026-12", 1)).toBe("2027-01");
    expect(moverMes("2026-01", -1)).toBe("2025-12");
  });

  it("nombra el mes", () => {
    expect(nombreDelMes("2026-12")).toBe("Diciembre 2026");
  });
});

describe("nombreDelDia", () => {
  it("dice Hoy, Ayer o el día con su fecha", () => {
    expect(nombreDelDia("2026-12-18", "2026-12-18")).toBe("Hoy");
    expect(nombreDelDia("2026-12-17", "2026-12-18")).toBe("Ayer");
    expect(nombreDelDia("2026-12-31", "2027-01-01")).toBe("Ayer");
    expect(nombreDelDia("2026-12-03", "2026-12-18")).toBe("Jue 3 dic");
  });
});
