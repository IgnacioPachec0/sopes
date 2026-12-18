import { describe, expect, it } from "vitest";
import { agruparCuentas, type Cuenta, type TipoCuenta } from "@/domain/cuenta";
import { dinero } from "@/domain/dinero";

const cuenta = (id: string, tipo: TipoCuenta): Cuenta => ({
  id,
  nombre: id,
  tipo,
  saldo: dinero(0, "ARS"),
});

describe("agruparCuentas", () => {
  it("separa la liquidez diaria del broker y respeta el orden", () => {
    const grupos = agruparCuentas([
      cuenta("ppi", "inversion"),
      cuenta("caja", "efectivo"),
      cuenta("galicia", "banco"),
      cuenta("mp", "billetera"),
    ]);
    expect(grupos.liquidez.map((c) => c.id)).toEqual(["caja", "galicia", "mp"]);
    expect(grupos.broker.map((c) => c.id)).toEqual(["ppi"]);
  });

  it("devuelve los dos grupos vacíos si no hay cuentas", () => {
    expect(agruparCuentas([])).toEqual({ liquidez: [], broker: [] });
  });
});
