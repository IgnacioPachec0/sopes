"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export function BotonAgregar() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          aria-label="Agregar movimiento"
          className="-mt-5 size-14 rounded-full ring-4 ring-fondo"
        >
          <Plus aria-hidden className="size-7" strokeWidth={2.5} />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="mx-auto max-w-md rounded-t-card pb-[calc(env(safe-area-inset-bottom)+1.5rem)]"
      >
        <SheetHeader>
          <SheetTitle>Nuevo movimiento</SheetTitle>
          {/* TODO: formulario de carga en ARS y USD */}
          <SheetDescription>
            Todavía no se pueden cargar movimientos.
          </SheetDescription>
        </SheetHeader>
      </SheetContent>
    </Sheet>
  );
}
