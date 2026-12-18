"use client";

import { useOptimistic, useTransition } from "react";
import { elegirMoneda } from "@/app/(app)/acciones-moneda";
import type { Moneda } from "@/domain/dinero";
import { cn } from "@/lib/utils";

const OPCIONES: Moneda[] = ["USD", "ARS"];

/**
 * USD | ARS. La perilla se mueve al instante (estado optimista) mientras el
 * servidor guarda la elección y recalcula los totales.
 */
export function SelectorMoneda({ moneda }: { moneda: Moneda }) {
  const [elegida, elegir] = useOptimistic(moneda);
  const [, empezar] = useTransition();

  const cambiar = (nueva: Moneda) => {
    if (nueva === elegida) return;
    empezar(async () => {
      elegir(nueva);
      await elegirMoneda(nueva);
    });
  };

  return (
    <div
      role="radiogroup"
      aria-label="Ver montos en"
      className="relative flex rounded-xl border border-borde bg-superficie p-0.5"
    >
      {/* La perilla: se desliza en vez de saltar, así se entiende qué cambió. */}
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-[10px] bg-superficie-elevada transition-transform duration-200 ease-out motion-reduce:transition-none",
          elegida === "ARS" && "translate-x-full",
        )}
      />
      {OPCIONES.map((opcion) => (
        <button
          key={opcion}
          type="button"
          role="radio"
          aria-checked={elegida === opcion}
          onClick={() => cambiar(opcion)}
          className={cn(
            "relative h-[22px] w-[31px] text-xs font-semibold transition-colors",
            // Área táctil de 44px sin agrandar el dibujo.
            "after:absolute after:-inset-x-1 after:-inset-y-3",
            elegida === opcion ? "text-texto" : "text-texto-terciario",
          )}
        >
          {opcion}
        </button>
      ))}
    </div>
  );
}
