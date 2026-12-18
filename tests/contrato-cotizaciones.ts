import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";
import {
  CotizacionNoDisponible,
  type ProveedorCotizaciones,
} from "@/domain/puertos/cotizaciones";

/**
 * Suite que tiene que pasar todo ProveedorCotizaciones (sustitución de Liskov).
 * `crear` recibe el MEP vigente, o nada si todavía no hay.
 */
export function contratoCotizaciones(
  nombre: string,
  crear: (mep?: string) => ProveedorCotizaciones,
) {
  describe(`contrato ProveedorCotizaciones: ${nombre}`, () => {
    it("devuelve el MEP sin perder precisión", async () => {
      const mep = await crear("1662.9001").obtenerMep();
      expect(mep).toBeInstanceOf(Decimal);
      expect(mep.toString()).toBe("1662.9001");
    });

    it("avisa si no hay cotización", async () => {
      await expect(crear().obtenerMep()).rejects.toThrow(
        CotizacionNoDisponible,
      );
    });
  });
}
