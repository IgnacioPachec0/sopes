"use client";

import { ChevronRight, Trash2 } from "lucide-react";
import { useActionState, useState } from "react";
import { borrarMiCuenta } from "@/app/(app)/cuentas/acciones";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

// Igual que PALABRA_PARA_BORRAR del caso de uso, que es el que decide.
const PALABRA = "BORRAR";

/**
 * Fila "Borrar mi cuenta" y su sheet de confirmación. Como no tiene vuelta
 * atrás, hay que escribir la palabra: un toque de más no alcanza para borrar
 * todo.
 */
export function BorrarMiCuenta() {
  const [confirmacion, setConfirmacion] = useState("");
  const [{ error }, accion, borrando] = useActionState(borrarMiCuenta, {});
  const listo = confirmacion.trim().toUpperCase() === PALABRA;

  return (
    <Sheet onOpenChange={() => setConfirmacion("")}>
      <SheetTrigger asChild>
        <button
          type="button"
          className="flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-superficie-elevada active:bg-superficie-elevada"
        >
          <span
            aria-hidden
            className="flex size-[33px] shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive"
          >
            <Trash2 className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-destructive">
              Borrar mi cuenta
            </span>
            <span className="block text-sm text-texto-terciario">
              Todos tus datos y las claves de tu broker
            </span>
          </span>
          <ChevronRight
            aria-hidden
            className="size-4 shrink-0 text-texto-terciario"
          />
        </button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="mx-auto max-w-md rounded-t-card pb-[calc(env(safe-area-inset-bottom)+1.5rem)]"
      >
        <SheetHeader>
          <SheetTitle>¿Borrar tu cuenta?</SheetTitle>
          <SheetDescription>
            Se borran tus cuentas, movimientos, presupuestos y atajos, y se
            desconecta tu broker. No se puede deshacer.
          </SheetDescription>
        </SheetHeader>
        <form action={accion} className="flex flex-col gap-4 px-4">
          <a
            href="/movimientos/exportar"
            download
            className="text-sm font-semibold text-marca underline-offset-4 hover:underline"
          >
            Antes, descargá tus movimientos en CSV
          </a>
          <div className="flex flex-col gap-2">
            <label
              htmlFor="confirmacion"
              className="tipo-caption font-semibold tracking-wide text-texto-terciario uppercase"
            >
              Escribí {PALABRA} para confirmar
            </label>
            <input
              id="confirmacion"
              name="confirmacion"
              value={confirmacion}
              onChange={(e) => setConfirmacion(e.target.value)}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "error-borrar" : undefined}
              className="h-12 w-full rounded-lg border border-borde-fuerte bg-superficie px-4 text-texto outline-none focus-visible:border-destructive focus-visible:ring-3 focus-visible:ring-destructive/40"
            />
          </div>
          {error && (
            <p
              id="error-borrar"
              role="alert"
              className="text-sm text-destructive"
            >
              {error}
            </p>
          )}
          <Button
            type="submit"
            variant="destructive"
            size="lg"
            disabled={!listo || borrando}
          >
            {borrando ? "Borrando…" : "Borrar todo"}
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
