import type { TipoCuenta } from "@/domain/cuenta";
import type { Moneda } from "@/domain/dinero";

/**
 * Las cuentas que casi todos tienen. En la bienvenida se eligen con un toque
 * y se les puede cambiar el nombre y poner el saldo. El tipo y la moneda los
 * fija esta lista: el formulario solo manda cuáles se eligieron.
 */
export const CUENTAS_SUGERIDAS: readonly {
  nombre: string;
  tipo: TipoCuenta;
  moneda: Moneda;
  detalle: string;
}[] = [
  { nombre: "Efectivo", tipo: "efectivo", moneda: "ARS", detalle: "Pesos" },
  {
    nombre: "Banco",
    tipo: "banco",
    moneda: "ARS",
    detalle: "Caja de ahorro en pesos",
  },
  {
    nombre: "Dólares",
    tipo: "banco",
    moneda: "USD",
    detalle: "Caja o billetes en dólares",
  },
  {
    nombre: "Mercado Pago",
    tipo: "billetera",
    moneda: "ARS",
    detalle: "Billetera virtual",
  },
];
