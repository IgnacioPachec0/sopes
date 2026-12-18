import type Decimal from "decimal.js";
import { formatearCorto } from "@/components/formato";
import { MontoAnimado } from "@/components/monto-animado";
import type { Dinero, Moneda } from "@/domain/dinero";
import { aOtraMoneda } from "@/domain/patrimonio";

/** La plata del día a día, toda junta, en la moneda que eligió. */
export function TotalLiquido({
  total,
  mep,
  cantidad,
  moneda,
}: {
  /** En USD. */
  total?: Dinero;
  mep?: Decimal;
  cantidad: number;
  moneda: Moneda;
}) {
  const cuentas = `${cantidad} ${cantidad === 1 ? "cuenta" : "cuentas"}`;
  const enPesos = total && mep && aOtraMoneda(total, mep);
  const [principal, otra] =
    moneda === "ARS" ? [enPesos, total] : [total, enPesos];

  return (
    <section
      aria-label="Total líquido"
      className="mb-6 rounded-card border border-borde bg-superficie p-5"
    >
      <p className="tipo-caption font-semibold tracking-wide text-texto-terciario uppercase">
        Total líquido
      </p>
      {principal && otra ? (
        <>
          <p className="mt-2 tipo-saldo">
            <MontoAnimado
              monto={principal.monto.toString()}
              moneda={principal.moneda}
            />
          </p>
          <p className="mt-1 tipo-body-sm text-texto-terciario">
            ≈ {formatearCorto(otra, { redondo: true })} · {cuentas}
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
