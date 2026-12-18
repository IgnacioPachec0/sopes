import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";
import { aFilas, sinTildes } from "@/components/movimientos/filas";
import { dinero } from "@/domain/dinero";

const cuentas = [
  {
    id: "g",
    nombre: "Galicia",
    tipo: "banco" as const,
    saldo: dinero(0, "ARS"),
  },
  {
    id: "u",
    nombre: "Caja USD",
    tipo: "banco" as const,
    saldo: dinero(0, "USD"),
  },
];
const categorias = [{ id: "s", nombre: "Supermercado" }];
const HOY = "2026-12-18";

describe("aFilas", () => {
  it("un gasto con nota: la nota de título y la categoría en el detalle", () => {
    const [fila] = aFilas(
      {
        cuentas,
        categorias,
        mep: new Decimal(1000),
        movimientos: [
          {
            id: "1",
            tipo: "gasto",
            cuentaId: "g",
            categoriaId: "s",
            dinero: dinero(48320, "ARS"),
            fecha: HOY,
            nota: "Coto",
            cotizacionMep: new Decimal(1185),
          },
        ],
      },
      HOY,
    );
    expect(fila).toMatchObject({
      dia: "Hoy",
      titulo: "Coto",
      detalle: "Supermercado · Galicia",
      categoria: "Supermercado",
      monto: "−$ 48.320",
      equivalente: "USD 40,78",
    });
    expect(Number(fila!.efecto)).toBeCloseTo(-40.776, 2);
    expect(fila!.busqueda).toContain("coto");
  });

  it("una transferencia de pesos a dólares muestra lo que llegó", () => {
    const [fila] = aFilas(
      {
        cuentas,
        categorias,
        movimientos: [
          {
            id: "2",
            tipo: "transferencia",
            cuentaId: "g",
            cuentaDestinoId: "u",
            dinero: dinero(500000, "ARS"),
            dineroDestino: dinero("421.94", "USD"),
            fecha: "2026-12-17",
            nota: "",
          },
        ],
      },
      HOY,
    );
    expect(fila).toMatchObject({
      dia: "Ayer",
      titulo: "A Caja USD",
      detalle: "Transferencia · Galicia",
      monto: "$ 500.000",
      equivalente: "USD 421,94",
      efecto: "0",
    });
  });

  it("sin cotización no inventa el equivalente", () => {
    const [fila] = aFilas(
      {
        cuentas,
        categorias,
        movimientos: [
          {
            id: "3",
            tipo: "ingreso",
            cuentaId: "g",
            dinero: dinero(100, "ARS"),
            fecha: HOY,
            nota: "",
          },
        ],
      },
      HOY,
    );
    expect(fila).toMatchObject({ titulo: "Ingreso", monto: "+$ 100" });
    expect(fila!.equivalente).toBeUndefined();
    expect(fila!.efecto).toBeUndefined();
  });
});

it("el total del día puede ir en pesos", () => {
  const [fila] = aFilas(
    {
      cuentas,
      categorias,
      movimientos: [
        {
          id: "4",
          tipo: "gasto",
          cuentaId: "u",
          dinero: dinero(10, "USD"),
          fecha: HOY,
          nota: "",
          cotizacionMep: new Decimal(1200),
        },
      ],
    },
    HOY,
    "ARS",
  );
  expect(fila!.efecto).toBe("-12000");
});

describe("sinTildes", () => {
  it("busca igual con o sin tildes", () => {
    expect(sinTildes("Café Martínez")).toBe("cafe martinez");
  });
});
