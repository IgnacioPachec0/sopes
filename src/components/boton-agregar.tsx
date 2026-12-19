"use client";

import { Plus } from "lucide-react";
import { useOffline } from "next/offline";
import { useState, useTransition } from "react";
import {
  type DatosSheet,
  datosParaCargar,
  borrarMovimiento,
  type EstadoCarga,
} from "@/app/(app)/movimientos/acciones";
import { Avisos, avisar } from "@/components/avisos";
import { CargaRapida } from "@/components/movimientos/carga-rapida";
import { cola, DATOS_GUARDADOS } from "@/components/movimientos/cola";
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

function datosGuardados(): DatosSheet | undefined {
  try {
    const crudo = localStorage.getItem(DATOS_GUARDADOS);
    return crudo ? (JSON.parse(crudo) as DatosSheet) : undefined;
  } catch {
    return undefined;
  }
}

export function BotonAgregar() {
  const [abierto, setAbierto] = useState(false);
  const [datos, setDatos] = useState<DatosSheet>();
  const [, empezar] = useTransition();
  const offline = useOffline();

  // Las cuentas y categorías se piden al abrir, así siempre están al día y
  // ninguna pantalla paga el costo de traerlas si no se usa el "+". Sin
  // señal se usan las de la última vez.
  const cambiar = (abrir: boolean) => {
    setAbierto(abrir);
    if (!abrir) return;
    const guardados = datosGuardados();
    if ((offline || !navigator.onLine) && guardados) {
      setDatos(guardados);
      return;
    }
    setDatos(undefined);
    empezar(async () => {
      const nuevos = await datosParaCargar();
      if (!nuevos.error) {
        localStorage.setItem(DATOS_GUARDADOS, JSON.stringify(nuevos));
      }
      setDatos(nuevos);
    });
  };

  const alGuardar = (
    { id, tipo, atajo, enCola }: Guardado,
    conAtajo?: string,
  ) => {
    setAbierto(false);
    if (enCola) {
      avisar("Sin señal: quedó en el celular y se manda al volver", () => {
        // Si todavía no salió, alcanza con sacarlo de la cola.
        if (cola.pendientes().some((c) => c.id === id)) cola.quitar(id);
        else deshacer(id);
      });
      return;
    }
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
              role="status"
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
