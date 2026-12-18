"use client";

import type { Moneda } from "@/domain/dinero";
import CountUp from "@/components/react-bits/count-up";

/**
 * Un monto grande que rueda como un cuentakilómetros cuando cambia: al
 * aparecer y al pasar de USD a pesos. Sin centavos, con punto de miles.
 * Respeta "reducir movimiento" del sistema: ahí salta directo al valor.
 */
export function MontoAnimado({
  monto,
  moneda,
  className,
}: {
  /** El monto como texto decimal ("8876.42"): un Decimal no cruza al navegador. */
  monto: string;
  moneda: Moneda;
  className?: string;
}) {
  return (
    <CountUp
      to={Math.round(Number(monto))}
      prefix={moneda === "USD" ? "USD " : "$ "}
      separator="."
      decimals={0}
      mode="roll"
      easing="spring"
      duration={1.1}
      trigger="load"
      className={className}
    />
  );
}
