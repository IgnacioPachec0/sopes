"use client";

import { Check } from "lucide-react";
import { useActionState, useState } from "react";
import {
  crearPrimerasCuentas,
  type EstadoPrimerasCuentas,
} from "@/app/bienvenida/acciones";
import { CUENTAS_SUGERIDAS } from "@/components/bienvenida/sugeridas";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const CAMPO =
  "h-11 w-full min-w-0 rounded-lg border border-borde-fuerte bg-fondo px-3 text-texto outline-none placeholder:text-texto-terciario focus-visible:border-marca focus-visible:ring-3 focus-visible:ring-marca/50";

/**
 * Paso 2: elegir las cuentas con un toque. Arranca con Efectivo elegida,
 * porque casi todos la tienen, y el saldo es opcional: se puede poner después.
 */
export function PrimerasCuentas() {
  const [elegidas, setElegidas] = useState<Set<number>>(() => new Set([0]));
  const [{ error }, accion, creando] = useActionState<
    EstadoPrimerasCuentas,
    FormData
  >(crearPrimerasCuentas, {});

  const alternar = (i: number) =>
    setElegidas((previas) => {
      const nuevas = new Set(previas);
      if (nuevas.has(i)) nuevas.delete(i);
      else nuevas.add(i);
      return nuevas;
    });

  return (
    <form action={accion} className="flex flex-col gap-3">
      <ul className="flex flex-col gap-2">
        {CUENTAS_SUGERIDAS.map((cuenta, i) => {
          const elegida = elegidas.has(i);
          return (
            <li
              key={cuenta.nombre}
              className={cn(
                "rounded-card border bg-superficie transition-colors",
                elegida ? "border-marca" : "border-borde",
              )}
            >
              <label className="flex cursor-pointer items-center gap-3 p-4">
                <input
                  type="checkbox"
                  name="elegidas"
                  value={i}
                  checked={elegida}
                  onChange={() => alternar(i)}
                  className="peer sr-only"
                />
                <span
                  aria-hidden
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full border transition-colors peer-focus-visible:ring-3 peer-focus-visible:ring-marca/50",
                    elegida
                      ? "border-marca bg-marca text-fondo"
                      : "border-borde-fuerte",
                  )}
                >
                  {elegida && <Check className="size-4" strokeWidth={3} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{cuenta.nombre}</span>
                  <span className="block text-sm text-texto-terciario">
                    {cuenta.detalle}
                  </span>
                </span>
                <span className="tipo-caption font-semibold text-texto-terciario">
                  {cuenta.moneda}
                </span>
              </label>
              {elegida && (
                <div className="grid grid-cols-[1fr_9rem] gap-2 px-4 pb-4">
                  <label className="flex flex-col gap-1">
                    <span className="sr-only">Nombre de {cuenta.nombre}</span>
                    <input
                      name={`nombre-${i}`}
                      defaultValue={cuenta.nombre}
                      maxLength={60}
                      autoComplete="off"
                      required
                      className={CAMPO}
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="sr-only">
                      Saldo de {cuenta.nombre} en {cuenta.moneda}
                    </span>
                    <input
                      name={`saldo-${i}`}
                      inputMode="decimal"
                      placeholder={`Saldo ${cuenta.moneda === "USD" ? "USD" : "$"}`}
                      autoComplete="off"
                      className={cn(CAMPO, "text-right tabular-nums")}
                    />
                  </label>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {error && (
        <p role="alert" className="text-error">
          {error}
        </p>
      )}

      <Button
        type="submit"
        size="lg"
        className="mt-3 w-full"
        disabled={elegidas.size === 0 || creando}
      >
        {creando
          ? "Creando…"
          : elegidas.size === 1
            ? "Crear 1 cuenta"
            : `Crear ${elegidas.size} cuentas`}
      </Button>
      <p className="text-center tipo-caption text-texto-terciario">
        El saldo es opcional. Después sumás más cuentas desde Cuentas.
      </p>
    </form>
  );
}
