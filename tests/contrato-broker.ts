import { describe, expect, it } from "vitest";
import { esFechaValida } from "@/domain/fecha";
import type { BrokerAdapter, RangoFechas } from "@/domain/puertos/broker";

/**
 * Suite que tiene que pasar todo BrokerAdapter (sustitución de Liskov).
 * El adaptador se arma con respuestas grabadas, nunca contra el broker real.
 * `rango` tiene que incluir al menos un movimiento.
 */
export function contratoBroker(
  nombre: string,
  crear: () => BrokerAdapter,
  rango: RangoFechas,
) {
  describe(`contrato BrokerAdapter: ${nombre}`, () => {
    it("se identifica", () => {
      expect(crear().id).toMatch(/^[a-z0-9-]+$/);
      expect(crear().nombre).not.toBe("");
    });

    it("valida credenciales con un booleano", async () => {
      expect(await crear().validarCredenciales()).toBeTypeOf("boolean");
    });

    it("devuelve saldos finitos y con plazo válido", async () => {
      for (const { dinero, plazoDias } of await crear().obtenerSaldos()) {
        expect(dinero.monto.isFinite()).toBe(true);
        expect(plazoDias).toBeGreaterThanOrEqual(0);
      }
    });

    it("devuelve posiciones completas", async () => {
      for (const p of await crear().obtenerPosiciones()) {
        expect(p.ticker).not.toBe("");
        expect(p.cantidad.isFinite()).toBe(true);
        expect(p.precio.monto.isFinite()).toBe(true);
        expect(p.valuacion.monto.isFinite()).toBe(true);
      }
    });

    it("devuelve movimientos dentro del rango, sin ids repetidos", async () => {
      const movimientos = await crear().obtenerMovimientos(rango);
      expect(movimientos.length).toBeGreaterThan(0);
      for (const m of movimientos) {
        expect(esFechaValida(m.fecha)).toBe(true);
        expect(m.fecha >= rango.desde && m.fecha <= rango.hasta).toBe(true);
        expect(m.monto.isFinite()).toBe(true);
      }
      const ids = movimientos.map((m) => m.idExterno);
      expect(new Set(ids).size).toBe(ids.length);
    });

    it("mantiene los ids al repetir la consulta", async () => {
      const ids = async () =>
        (await crear().obtenerMovimientos(rango)).map((m) => m.idExterno);
      expect(await ids()).toEqual(await ids());
    });
  });
}
