"use client";

import { Check, Plus, Undo2 } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import {
  type DatosSheet,
  datosParaCargar,
  deshacerMovimiento,
  type EstadoCarga,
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

type Guardado = NonNullable<EstadoCarga["guardado"]>;

const LISTO: Record<Guardado["tipo"], string> = {
  gasto: "Listo, gasto guardado",
  ingreso: "Listo, ingreso guardado",
  transferencia: "Listo, transferencia guardada",
};

/** El aviso dura lo justo para tocar "Deshacer" sin estorbar. */
const DURACION_AVISO = 5000;

export function BotonAgregar() {
  const [abierto, setAbierto] = useState(false);
  const [datos, setDatos] = useState<DatosSheet>();
  const [aviso, setAviso] = useState<{ texto: string; deshacer?: string }>();
  const temporizador = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [, empezar] = useTransition();

  const avisar = (texto: string, deshacer?: string) => {
    clearTimeout(temporizador.current);
    setAviso({ texto, deshacer });
    temporizador.current = setTimeout(
      () => setAviso(undefined),
      DURACION_AVISO,
    );
  };

  // Las cuentas y categorías se piden al abrir, así siempre están al día y
  // ninguna pantalla paga el costo de traerlas si no se usa el "+".
  const cambiar = (abrir: boolean) => {
    setAbierto(abrir);
    if (!abrir) return;
    setDatos(undefined);
    empezar(async () => setDatos(await datosParaCargar()));
  };

  const alGuardar = ({ id, tipo }: Guardado) => {
    setAbierto(false);
    avisar(LISTO[tipo], id);
  };

  const deshacer = (id: string) =>
    empezar(async () => {
      const ok = await deshacerMovimiento(id);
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

      {/* Aviso de guardado, arriba de la barra. role=status: lo lee el lector de pantalla sin interrumpir. */}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+6rem)] z-40 mx-auto flex max-w-md justify-center px-5"
      >
        {aviso && (
          <div className="pointer-events-auto flex w-full items-center gap-3 rounded-lg border border-borde-fuerte bg-superficie-elevada py-2 pr-2 pl-4 shadow-lg motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2">
            <Check aria-hidden className="size-5 shrink-0 text-marca" />
            <p className="flex-1">{aviso.texto}</p>
            {aviso.deshacer && (
              <Button
                variant="ghost"
                className="h-11 text-marca"
                onClick={() => deshacer(aviso.deshacer!)}
              >
                <Undo2 aria-hidden />
                Deshacer
              </Button>
            )}
          </div>
        )}
      </div>
    </>
  );
}
