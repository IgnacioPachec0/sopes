"use client";

import { Plus } from "lucide-react";
import { useState, useTransition } from "react";
import {
  type DatosSheet,
  datosParaCargar,
} from "@/app/(app)/movimientos/acciones";
import { CargaRapida } from "@/components/movimientos/carga-rapida";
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
  const [abierto, setAbierto] = useState(false);
  const [datos, setDatos] = useState<DatosSheet>();
  const [, empezar] = useTransition();

  // Las cuentas y categorías se piden al abrir, así siempre están al día y
  // ninguna pantalla paga el costo de traerlas si no se usa el "+".
  const cambiar = (abrir: boolean) => {
    setAbierto(abrir);
    if (!abrir) return;
    setDatos(undefined);
    empezar(async () => setDatos(await datosParaCargar()));
  };

  return (
    <Sheet open={abierto} onOpenChange={cambiar}>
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
        className="mx-auto max-h-[95dvh] max-w-md overflow-y-auto rounded-t-card pb-[calc(env(safe-area-inset-bottom)+1.5rem)]"
      >
        <SheetHeader>
          <SheetTitle>Nuevo gasto</SheetTitle>
          <SheetDescription className="sr-only">
            Monto, cuenta y categoría del gasto. Se guarda con la fecha de hoy.
          </SheetDescription>
        </SheetHeader>
        {datos ? (
          <CargaRapida datos={datos} alGuardar={() => setAbierto(false)} />
        ) : (
          <div
            aria-busy="true"
            aria-label="Cargando"
            className="mx-4 h-96 animate-pulse rounded-card bg-superficie-elevada"
          />
        )}
      </SheetContent>
    </Sheet>
  );
}
