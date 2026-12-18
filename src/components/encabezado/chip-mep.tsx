"use client";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

/**
 * El dólar MEP de hoy, siempre a la vista: con él se pasa todo a USD. Al
 * tocarlo dice de cuándo es, para confiar (o no) en las conversiones.
 */
export function ChipMep({
  venta,
  ventaCompleta,
  actualizado,
  viejo,
}: {
  /** "$ 1.185", o nada si no hay cotización. */
  venta?: string;
  /** "$ 1.185,50", para el detalle. */
  ventaCompleta?: string;
  /** "hoy 15:30" o "ayer 18:00". */
  actualizado?: string;
  /** Más de un día sin actualizar. */
  viejo?: boolean;
}) {
  return (
    <Popover>
      <PopoverTrigger
        aria-label={
          venta ? `Dólar MEP ${venta}. Ver detalle` : "Dólar MEP sin datos"
        }
        className="relative flex h-[27px] items-center gap-1 rounded-full border border-borde bg-superficie px-2 text-xs font-semibold text-texto-secundario tabular-nums transition-colors after:absolute after:inset-x-0 after:-inset-y-2 hover:border-borde-fuerte"
      >
        <span
          aria-hidden
          className={
            viejo
              ? "size-1.5 rounded-full bg-[#f59e0b]"
              : "size-1.5 rounded-full bg-marca motion-safe:animate-pulse"
          }
        />
        <span className="text-texto-terciario">MEP</span>
        {venta ?? "—"}
      </PopoverTrigger>
      <PopoverContent>
        <p className="tipo-caption font-semibold tracking-wide text-texto-terciario uppercase">
          Dólar MEP · venta
        </p>
        {ventaCompleta ? (
          <>
            <p className="mt-1 text-2xl font-extrabold tabular-nums">
              {ventaCompleta}
            </p>
            <p
              className={
                viejo
                  ? "mt-1 tipo-body-sm text-[#fcd34d]"
                  : "mt-1 tipo-body-sm text-texto-secundario"
              }
            >
              Actualizado {actualizado}
              {viejo && ". Puede estar desactualizado."}
            </p>
            <p className="mt-3 tipo-body-sm text-texto-terciario">
              Con este dólar pasamos tus pesos a USD en toda la app. Cada
              movimiento guarda el del día en que lo cargaste.
            </p>
          </>
        ) : (
          <p className="mt-1 tipo-body-sm text-texto-secundario">
            Todavía no tenemos la cotización. Mientras tanto, los montos se
            muestran en su moneda original.
          </p>
        )}
      </PopoverContent>
    </Popover>
  );
}
