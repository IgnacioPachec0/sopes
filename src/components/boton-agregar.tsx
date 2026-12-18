"use client";

import { Plus } from "lucide-react";
import { useState, useTransition } from "react";
import {
  type DatosSheet,
  datosParaCargar,
  borrarMovimiento,
  type EstadoCarga,
} from "@/app/(app)/movimientos/acciones";
import { Avisos, avisar } from "@/components/avisos";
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

type Guardado = NonNullable<EstadoCarga["guardado"]>;

const LISTO: Record<Guardado["tipo"], string> = {
  gasto: "Listo, gasto guardado",
  ingreso: "Listo, ingreso guardado",
  transferencia: "Listo, transferencia guardada",
};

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

  const alGuardar = ({ id, tipo, atajo }: Guardado, conAtajo?: string) => {
    setAbierto(false);
    const texto = conAtajo
      ? `Listo, ${conAtajo} cargado`
      : atajo?.ok
        ? `${LISTO[tipo]} y atajo creado`
        : atajo
          ? `${LISTO[tipo]}. El atajo no: ${atajo.error.charAt(0).toLowerCase()}${atajo.error.slice(1)}`
          : LISTO[tipo];
    avisar(texto, () => deshacer(id));
  };

  const deshacer = (id: string) =>
    empezar(async () => {
      const ok = await borrarMovimiento(id);
      avisar(
        ok ? "Listo, lo deshicimos" : "No pudimos deshacerlo. Probá de nuevo.",
      );
    });

  return (
    <>
      <Sheet open={abierto} onOpenChange={cambiar}>
        <SheetTrigger asChild>
          <Button
            aria-label="Agregar movimiento"
            className="-mt-5 size-14 rounded-full ring-4 ring-fondo transition-transform active:scale-95"
          >
            <Plus aria-hidden className="size-7" strokeWidth={2.5} />
          </Button>
        </SheetTrigger>
        <SheetContent
          side="bottom"
          className="mx-auto max-h-[95dvh] max-w-md overflow-y-auto rounded-t-card pb-[calc(env(safe-area-inset-bottom)+1.5rem)]"
        >
          <SheetHeader>
            <SheetTitle>Nuevo movimiento</SheetTitle>
            <SheetDescription className="sr-only">
              Gasto, ingreso o transferencia entre tus cuentas.
            </SheetDescription>
          </SheetHeader>
          {datos ? (
            <CargaRapida datos={datos} alGuardar={alGuardar} />
          ) : (
            <div
              aria-busy="true"
              aria-label="Cargando"
              className="mx-4 h-96 animate-pulse rounded-card bg-superficie-elevada"
            />
          )}
        </SheetContent>
      </Sheet>

      <Avisos />
    </>
  );
}
