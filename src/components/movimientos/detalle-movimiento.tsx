"use client";

import { Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { borrarMovimiento } from "@/app/(app)/movimientos/acciones";
import type { FilaMovimiento } from "@/components/movimientos/filas";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

/**
 * El detalle de un movimiento. Borrar pide un segundo toque en el mismo
 * botón: evita el error de un toque sin cortar el flujo con un diálogo.
 */
export function DetalleMovimiento({
  fila,
  alCerrar,
}: {
  fila?: FilaMovimiento;
  alCerrar: () => void;
}) {
  const [confirmando, setConfirmando] = useState(false);
  const [error, setError] = useState<string>();
  const [borrando, empezar] = useTransition();

  const cerrar = () => {
    setConfirmando(false);
    setError(undefined);
    alCerrar();
  };

  const borrar = () => {
    if (!fila) return;
    if (!confirmando) {
      setConfirmando(true);
      return;
    }
    empezar(async () => {
      if (await borrarMovimiento(fila.id)) cerrar();
      else setError("No pudimos borrarlo. Probá de nuevo.");
    });
  };

  return (
    <Sheet
      open={fila !== undefined}
      onOpenChange={(abrir) => !abrir && cerrar()}
    >
      <SheetContent
        side="bottom"
        className="mx-auto max-w-md rounded-t-card pb-[calc(env(safe-area-inset-bottom)+1.5rem)]"
      >
        {fila && (
          <>
            <SheetHeader className="items-center text-center">
              <SheetTitle>{fila.titulo}</SheetTitle>
              <SheetDescription className="sr-only">
                Detalle del movimiento
              </SheetDescription>
              <p
                className={cn(
                  "mt-1 tipo-saldo tabular-nums",
                  fila.tipo === "ingreso" && "text-marca",
                )}
              >
                {fila.monto}
              </p>
              {fila.equivalente && fila.tipo !== "transferencia" && (
                <p className="tipo-body-sm text-texto-terciario tabular-nums">
                  ≈ {fila.equivalente}
                </p>
              )}
            </SheetHeader>
            <dl className="mx-4 divide-y divide-borde rounded-card border border-borde bg-superficie">
              {fila.campos.map(({ etiqueta, valor }) => (
                <div
                  key={etiqueta}
                  className="flex justify-between gap-4 px-4 py-3"
                >
                  <dt className="text-texto-terciario">{etiqueta}</dt>
                  <dd className="text-right font-semibold first-letter:uppercase">
                    {valor}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="mx-4 mt-4">
              <Button
                variant={confirmando ? "destructive" : "ghost"}
                className={cn(
                  "h-12 w-full",
                  !confirmando && "text-error hover:text-error",
                )}
                disabled={borrando}
                onClick={borrar}
              >
                <Trash2 aria-hidden />
                {borrando
                  ? "Borrando…"
                  : confirmando
                    ? "Tocá de nuevo para borrar"
                    : "Borrar movimiento"}
              </Button>
              <p
                role="status"
                className="mt-2 min-h-4 text-center tipo-caption text-error"
              >
                {error}
              </p>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
