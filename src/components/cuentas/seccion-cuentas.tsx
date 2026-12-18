import type Decimal from "decimal.js";
import type { ReactNode } from "react";
import { FilaCuenta } from "@/components/cuentas/fila-cuenta";
import type { Cuenta } from "@/domain/cuenta";

/** Un título ("Cuentas", "Brokers"), una acción opcional y sus cuentas. */
export function SeccionCuentas({
  titulo,
  accion,
  cuentas,
  mep,
  children,
}: {
  titulo: string;
  accion?: ReactNode;
  cuentas: Cuenta[];
  mep?: Decimal;
  children?: ReactNode;
}) {
  const id = `seccion-${titulo.toLowerCase()}`;
  return (
    <section aria-labelledby={id} className="mb-6">
      <div className="mb-3 flex min-h-9 items-center justify-between">
        <h2 id={id} className="font-heading text-lg font-extrabold">
          {titulo}
        </h2>
        {accion}
      </div>
      {cuentas.length > 0 && (
        <ul className="flex flex-col gap-2">
          {cuentas.map((cuenta) => (
            <FilaCuenta key={cuenta.id} cuenta={cuenta} mep={mep} />
          ))}
        </ul>
      )}
      {children}
    </section>
  );
}
