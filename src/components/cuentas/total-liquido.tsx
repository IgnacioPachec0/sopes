import type Decimal from "decimal.js";
import type { Dinero } from "@/domain/dinero";
import { aOtraMoneda } from "@/domain/patrimonio";
import { formatearCorto } from "@/components/formato";

/** La plata del día a día, toda junta en USD. */
export function TotalLiquido({
  total,
  mep,
  cantidad,
}: {
  total?: Dinero;
  mep?: Decimal;
  cantidad: number;
}) {
  const cuentas = `${cantidad} ${cantidad === 1 ? "cuenta" : "cuentas"}`;
  return (
    <section
      aria-label="Total líquido"
      className="mb-6 rounded-card border border-borde bg-superficie p-5"
    >
      <p className="tipo-caption font-semibold tracking-wide text-texto-terciario uppercase">
        Total líquido
      </p>
      {total && mep ? (
        <>
          <p className="mt-2 tipo-saldo">{formatearCorto(total)}</p>
          <p className="mt-1 tipo-body-sm text-texto-terciario">
            ≈ {formatearCorto(aOtraMoneda(total, mep), { redondo: true })} ·{" "}
            {cuentas}
          </p>
        </>
      ) : (
        <p className="mt-2 tipo-body-sm text-texto-terciario">
          Todavía no tenemos la cotización del MEP para sumar tus {cuentas}.
        </p>
      )}
    </section>
  );
}
