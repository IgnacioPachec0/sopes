import { describe, expect, it, vi } from "vitest";
import {
  interpretar,
  sincronizar,
} from "../supabase/functions/sync-cotizaciones/sincronizar.ts";

const casa = (nombre: string, cambio: object = {}) => ({
  casa: nombre,
  compra: 1612.5,
  venta: 1662.9,
  fechaActualizacion: "2026-12-07T21:12:00.000Z",
  ...cambio,
});

describe("interpretar", () => {
  it("traduce las casas que usamos e ignora el resto", () => {
    const filas = interpretar(
      ["oficial", "blue", "bolsa", "cripto", "constructor"].map((c) => casa(c)),
      "api.test",
    );
    expect(filas.map((f) => f.tipo)).toEqual(["oficial", "blue", "mep"]);
    expect(filas[2]).toEqual({
      tipo: "mep",
      compra: 1612.5,
      venta: 1662.9,
      fuente: "api.test",
      fecha_hora: "2026-12-07T21:12:00.000Z",
    });
  });

  it("descarta una cotización inválida sin perder el MEP", () => {
    const filas = interpretar(
      [casa("bolsa"), casa("blue", { venta: null }), null],
      "x",
    );
    expect(filas.map((f) => f.tipo)).toEqual(["mep"]);
  });

  it.each([
    [{ error: "x" }],
    [[]],
    [[casa("blue")]],
    [[casa("bolsa", { venta: 0 })]],
    [[casa("bolsa", { compra: "1600" })]],
    [[casa("bolsa", { fechaActualizacion: "ayer" })]],
  ])("lanza si no hay un MEP válido (%#)", (cuerpo) => {
    expect(() => interpretar(cuerpo, "x")).toThrow();
  });
});

describe("sincronizar", () => {
  const config = {
    apiUrl: "https://api.test/v1/dolares",
    supabaseUrl: "https://base.test",
    serviceRoleKey: "clave",
  };

  it("guarda ignorando duplicados", async () => {
    const pedir = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json([casa("bolsa")]))
      .mockResolvedValueOnce(new Response(null, { status: 201 }));
    await sincronizar(config, pedir);

    const [url, opciones] = pedir.mock.calls[1]!;
    expect(url).toContain("on_conflict=tipo,fuente,fecha_hora");
    expect(opciones?.headers).toMatchObject({
      prefer: expect.stringContaining("ignore-duplicates"),
    });
  });

  it("no escribe si la API falla", async () => {
    const pedir = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(null, { status: 500 }));
    await expect(sincronizar(config, pedir)).rejects.toThrow("500");
    expect(pedir).toHaveBeenCalledOnce();
  });

  it("lanza si la base rechaza el guardado", async () => {
    const pedir = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json([casa("bolsa")]))
      .mockResolvedValueOnce(new Response(null, { status: 401 }));
    await expect(sincronizar(config, pedir)).rejects.toThrow("401");
  });
});
