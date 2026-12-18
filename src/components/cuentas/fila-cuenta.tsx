import type Decimal from "decimal.js";
import { type Cuenta, puedeArchivarse, type TipoCuenta } from "@/domain/cuenta";
import { aOtraMoneda } from "@/domain/patrimonio";
import { OpcionesCuenta } from "@/components/cuentas/opciones-cuenta";
import { formatearCorto } from "@/components/formato";
import { cn } from "@/lib/utils";

const TIPO: Record<TipoCuenta, string> = {
  banco: "Banco",
  billetera: "Billetera",
  efectivo: "Efectivo",
  inversion: "Broker",
};

const MONEDA = { ARS: "Pesos", USD: "Dólares" } as const;

// Los colores de las iniciales del prototipo: uno por tipo de cuenta, así se
// distingue de un vistazo un banco de una billetera.
const COLOR: Record<TipoCuenta, string> = {
  banco: "bg-[#f97316]/14 text-[#f97316]",
  billetera: "bg-[#38bdf8]/14 text-[#38bdf8]",
  efectivo: "bg-[#10b981]/14 text-[#10b981]",
  inversion: "bg-[#6366f1]/15 text-[#c7d2fe]",
};

/** "PPI" queda igual; "Galicia" pasa a "GA". */
function iniciales(nombre: string): string {
  const limpio = nombre.replace(/[^\p{L}\p{N}]/gu, "");
  if (limpio.length <= 3 && limpio === limpio.toUpperCase())
    return limpio || "?";
  return limpio.slice(0, 2).toUpperCase();
}

/** Una cuenta: iniciales, tipo, saldo y su equivalente en la otra moneda. */
export function FilaCuenta({ cuenta, mep }: { cuenta: Cuenta; mep?: Decimal }) {
  const { id, nombre, tipo, saldo, archivada = false } = cuenta;
  const negativo = saldo.monto.isNegative() && !saldo.monto.isZero();

  return (
    <li>
      <OpcionesCuenta
        cuenta={{
          id,
          nombre,
          saldo: formatearCorto(saldo),
          enCero: puedeArchivarse(cuenta),
          archivada,
        }}
      >
        <div
          className={cn(
            "flex items-center gap-3 rounded-card border border-borde bg-superficie p-4",
            archivada && "opacity-60",
          )}
        >
          <span
            aria-hidden
            className={cn(
              "flex size-[33px] shrink-0 items-center justify-center rounded-full text-xs font-extrabold",
              COLOR[tipo],
            )}
          >
            {iniciales(nombre)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{nombre}</p>
            <p className="truncate tipo-caption text-texto-terciario">
              {TIPO[tipo]} · {MONEDA[saldo.moneda]}
            </p>
          </div>
          <div className="text-right">
            <p
              className={cn(
                "font-semibold whitespace-nowrap tabular-nums",
                negativo && "text-[#f87171]",
              )}
            >
              {formatearCorto(saldo)}
            </p>
            <p
              className={cn(
                "tipo-caption whitespace-nowrap tabular-nums",
                negativo ? "text-[#fca5a5]" : "text-texto-terciario",
              )}
            >
              {negativo
                ? "Saldo negativo"
                : mep
                  ? formatearCorto(aOtraMoneda(saldo, mep), { redondo: true })
                  : null}
            </p>
          </div>
        </div>
      </OpcionesCuenta>
    </li>
  );
}
