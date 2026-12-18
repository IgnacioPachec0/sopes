"use client";

import { Archive, ArchiveRestore } from "lucide-react";
import { type ReactNode, useState, useTransition } from "react";
import { archivar } from "@/app/(app)/cuentas/acciones";
import { avisar } from "@/components/avisos";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

export interface CuentaResumida {
  id: string;
  nombre: string;
  /** "$ 12.500", como se muestra. */
  saldo: string;
  enCero: boolean;
  archivada: boolean;
}

/**
 * La fila de una cuenta es un botón: abre sus opciones. Archivar no pide
 * confirmación porque se deshace desde el aviso.
 */
export function OpcionesCuenta({
  cuenta,
  children,
}: {
  cuenta: CuentaResumida;
  children: ReactNode;
}) {
  const [abierto, setAbierto] = useState(false);
  const [error, setError] = useState<string>();
  const [cambiando, empezar] = useTransition();

  const cambiar = (archivada: boolean) =>
    empezar(async () => {
      const resultado = await archivar(cuenta.id, archivada);
      if (resultado.error) {
        setError(resultado.error);
        return;
      }
      setAbierto(false);
      avisar(
        archivada
          ? `Listo, archivamos ${cuenta.nombre}`
          : `Listo, ${cuenta.nombre} volvió a tus cuentas`,
        () =>
          void archivar(cuenta.id, !archivada).then(({ error: fallo }) =>
            avisar(fallo ?? "Listo, lo deshicimos"),
          ),
      );
    });

  return (
    <Sheet
      open={abierto}
      onOpenChange={(abrir) => {
        setAbierto(abrir);
        if (!abrir) setError(undefined);
      }}
    >
      <button
        type="button"
        onClick={() => setAbierto(true)}
        aria-label={`Opciones de ${cuenta.nombre}`}
        className="w-full rounded-card text-left transition-transform focus-visible:ring-3 focus-visible:ring-marca/50 focus-visible:outline-none active:scale-[0.99]"
      >
        {children}
      </button>
      <SheetContent
        side="bottom"
        className="mx-auto max-w-md rounded-t-card pb-[calc(env(safe-area-inset-bottom)+1.5rem)]"
      >
        <SheetHeader className="items-center text-center">
          <SheetTitle>{cuenta.nombre}</SheetTitle>
          <SheetDescription>
            {cuenta.archivada ? "Archivada · " : ""}Saldo {cuenta.saldo}
          </SheetDescription>
        </SheetHeader>
        <div className="mx-4 flex flex-col gap-3">
          {cuenta.archivada ? (
            <>
              <p className="tipo-body-sm text-texto-secundario">
                No aparece para cargar movimientos. Sus movimientos viejos
                siguen en tu historial.
              </p>
              <Button
                className="h-12"
                disabled={cambiando}
                onClick={() => cambiar(false)}
              >
                <ArchiveRestore aria-hidden />
                {cambiando ? "Desarchivando…" : "Desarchivar"}
              </Button>
            </>
          ) : (
            <>
              <p className="tipo-body-sm text-texto-secundario">
                {cuenta.enCero
                  ? "Archivala si ya no la usás: deja de aparecer para cargar, y sus movimientos quedan en tu historial."
                  : `Para archivarla, dejala en cero: transferí ${cuenta.saldo} a otra cuenta. Así esa plata no desaparece de tu patrimonio.`}
              </p>
              <Button
                variant="outline"
                className="h-12"
                disabled={!cuenta.enCero || cambiando}
                onClick={() => cambiar(true)}
              >
                <Archive aria-hidden />
                {cambiando ? "Archivando…" : "Archivar cuenta"}
              </Button>
            </>
          )}
          <p
            role="status"
            className="min-h-4 text-center tipo-caption text-error"
          >
            {error}
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
}
