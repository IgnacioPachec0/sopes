import { createClient } from "@supabase/supabase-js";
import { expect, it } from "vitest";
import { CotizacionesSupabase } from "@/infrastructure/supabase/cotizaciones";
import { contratoCotizaciones } from "../../../tests/contrato-cotizaciones";
import { CotizacionesEnMemoria } from "../../../tests/repositorios-en-memoria";

const conRespuesta = (respuesta: () => Response) =>
  new CotizacionesSupabase(
    createClient("http://base.test", "clave", {
      global: { fetch: async () => respuesta() },
    }),
  );

contratoCotizaciones("en memoria", (mep) => new CotizacionesEnMemoria(mep));

contratoCotizaciones("Supabase", (mep) =>
  conRespuesta(() =>
    Response.json(
      mep === undefined
        ? []
        : [{ venta: mep, fecha_hora: "2026-12-18T18:30:00+00:00" }],
    ),
  ),
);

it("un error de la base no pasa por falta de cotización", async () => {
  const proveedor = conRespuesta(() =>
    Response.json({ message: "sin permiso" }, { status: 403 }),
  );
  await expect(proveedor.obtenerMep()).rejects.toThrow("sin permiso");
});

it("dice de cuándo es el MEP", async () => {
  const proveedor = conRespuesta(() =>
    Response.json([
      { venta: "1185.5", fecha_hora: "2026-12-18T18:30:00+00:00" },
    ]),
  );
  const { venta, fechaHora } = await proveedor.ultimaMep();
  expect(venta.toString()).toBe("1185.5");
  expect(fechaHora.toISOString()).toBe("2026-12-18T18:30:00.000Z");
});
