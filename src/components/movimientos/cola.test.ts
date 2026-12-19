import { describe, expect, it } from "vitest";
import { type CargaPendiente, crearCola } from "@/components/movimientos/cola";

function enMemoria() {
  const datos = new Map<string, string>();
  return {
    getItem: (k: string) => datos.get(k) ?? null,
    setItem: (k: string, v: string) => void datos.set(k, v),
    removeItem: (k: string) => void datos.delete(k),
  };
}

const carga = (id: string): CargaPendiente => ({
  id,
  campos: [["monto", "1500"]],
  cargadaEn: "2026-12-19T01:00:00Z",
});

describe("cola de cargas", () => {
  it("guarda cada carga una sola vez, en orden", () => {
    const almacen = enMemoria();
    const cola = crearCola(() => almacen);
    cola.encolar(carga("a"));
    cola.encolar(carga("b"));
    cola.encolar(carga("a"));
    expect(cola.pendientes().map((c) => c.id)).toEqual(["a", "b"]);
    // Sobrevive a "cerrar la app": otra cola sobre el mismo almacén.
    expect(crearCola(() => almacen).pendientes()).toHaveLength(2);
  });

  it("manda en orden, cuenta las rechazadas y las saca a todas", async () => {
    const almacen = enMemoria();
    const conAlmacen = crearCola(() => almacen);
    conAlmacen.encolar(carga("a"));
    conAlmacen.encolar(carga("b"));
    const mandadas: string[] = [];
    const resultado = await conAlmacen.enviar(async (c) => {
      mandadas.push(c.id);
      return c.id === "a" ? "guardada" : "rechazada";
    });
    expect(mandadas).toEqual(["a", "b"]);
    expect(resultado).toEqual({ guardadas: 1, rechazadas: 1 });
    expect(conAlmacen.pendientes()).toEqual([]);
  });

  it("si mandar falla, corta y deja el resto para la próxima", async () => {
    const almacen = enMemoria();
    const cola = crearCola(() => almacen);
    cola.encolar(carga("a"));
    cola.encolar(carga("b"));
    const resultado = await cola.enviar(async (c) => {
      if (c.id === "b") throw new TypeError("Failed to fetch");
      return "guardada";
    });
    expect(resultado).toEqual({ guardadas: 1, rechazadas: 0 });
    expect(cola.pendientes().map((c) => c.id)).toEqual(["b"]);
  });

  it("vaciar borra todo y avisa", () => {
    const almacen = enMemoria();
    const cola = crearCola(() => almacen);
    let avisos = 0;
    cola.suscribir(() => avisos++);
    cola.encolar(carga("a"));
    cola.vaciar();
    expect(cola.pendientes()).toEqual([]);
    expect(avisos).toBe(2);
  });

  it("sin almacén (en el servidor) queda vacía y no falla", () => {
    const cola = crearCola(() => undefined);
    cola.encolar(carga("a"));
    expect(cola.pendientes()).toEqual([]);
  });
});
