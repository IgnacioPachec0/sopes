import type { Cuenta, TipoCuenta } from "@/domain/cuenta";
import { formatearDinero } from "@/domain/dinero";

const ETIQUETA_TIPO: Record<TipoCuenta, string> = {
  efectivo: "Efectivo",
  banco: "Banco",
  billetera: "Billetera",
  inversion: "Inversión",
};

/** Un grupo de cuentas (Liquidez diaria o Broker) con el saldo de cada una. */
export function GrupoCuentas({
  titulo,
  cuentas,
}: {
  titulo: string;
  cuentas: Cuenta[];
}) {
  if (cuentas.length === 0) return null;
  return (
    <section aria-labelledby={`grupo-${titulo}`} className="mb-6">
      <h2
        id={`grupo-${titulo}`}
        className="mb-2 tipo-caption font-semibold tracking-wide text-texto-terciario uppercase"
      >
        {titulo}
      </h2>
      <ul className="divide-y divide-borde rounded-card border border-borde bg-superficie">
        {cuentas.map((cuenta) => (
          <li
            key={cuenta.id}
            className="flex items-center justify-between gap-4 px-5 py-4"
          >
            <div className="min-w-0">
              <p className="truncate font-semibold">{cuenta.nombre}</p>
              <p className="tipo-body-sm text-texto-terciario">
                {ETIQUETA_TIPO[cuenta.tipo]} · {cuenta.saldo.moneda}
              </p>
            </div>
            <p className="font-semibold whitespace-nowrap tabular-nums">
              {formatearDinero(cuenta.saldo)}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
