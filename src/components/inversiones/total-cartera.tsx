import { RefreshCw, TriangleAlert } from "lucide-react";
import { formatearCorto } from "@/components/formato";
import { MontoAnimado } from "@/components/monto-animado";
import type { Dinero } from "@/domain/dinero";

/** El total del broker en la moneda elegida, y cuándo se actualizó. */
export function TotalCartera({
  nombre,
  principal,
  otra,
  cantidad,
  actualizada,
  vieja,
}: {
  nombre: string;
  /** El total en la moneda que eligió; sin MEP, no hay. */
  principal?: Dinero;
  otra?: Dinero;
  cantidad: number;
  /** "hace 4 min". */
  actualizada: string;
  /** El último intento falló: el dato es de antes. */
  vieja: boolean;
}) {
  const Icono = vieja ? TriangleAlert : RefreshCw;
  return (
    <section
      aria-label={`Cartera ${nombre}`}
      className="rounded-card border border-borde bg-superficie p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="tipo-caption font-semibold tracking-wide text-texto-terciario uppercase">
          Cartera {nombre}
        </p>
        <p
          className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 tipo-caption ${
            vieja
              ? "border-advertencia/40 bg-advertencia/10 text-advertencia"
              : "border-borde bg-superficie-elevada text-texto-secundario"
          }`}
        >
          <Icono aria-hidden className="size-3.5" />
          {vieja ? "Actualizado" : "Sincronizado"} {actualizada}
        </p>
      </div>
      {principal && otra ? (
        <>
          <p className="mt-3 tipo-saldo">
            <MontoAnimado
              monto={principal.monto.toString()}
              moneda={principal.moneda}
            />
          </p>
          <p className="mt-1 tipo-body-sm text-texto-terciario">
            ≈ {formatearCorto(otra, { redondo: true })} · {cantidad}{" "}
            {cantidad === 1 ? "posición" : "posiciones"}
          </p>
        </>
      ) : (
        <p className="mt-3 tipo-body-sm text-texto-terciario">
          Todavía no tenemos la cotización del MEP para sumar tu cartera.
        </p>
      )}
    </section>
  );
}
