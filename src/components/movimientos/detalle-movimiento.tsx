"use client";

import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState, useTransition } from "react";
import {
  borrarMovimiento,
  type DatosSheet,
  datosParaCargar,
  guardarMovimiento,
} from "@/app/(app)/movimientos/acciones";
import { avisar } from "@/components/avisos";
import { CargaRapida } from "@/components/movimientos/carga-rapida";
import type { Edicion, FilaMovimiento } from "@/components/movimientos/filas";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

/** Vuelve a guardar un movimiento tal como estaba: el "Deshacer" de editar. */
async function restaurar(original: Edicion) {
  const form = new FormData();
  const campos: Record<string, string | undefined> = {
    id: original.id,
    tipo: original.tipo,
    cuenta: original.cuentaId,
    destino: original.cuentaDestinoId,
    categoria: original.categoriaId,
    monto: original.monto,
    montoDestino: original.montoDestino,
    fecha: original.fecha,
    nota: original.nota,
  };
  for (const [campo, valor] of Object.entries(campos)) {
    if (valor) form.set(campo, valor);
  }
  const { guardado } = await guardarMovimiento({}, form);
  avisar(
    guardado
      ? "Listo, quedó como estaba"
      : "No pudimos deshacerlo. Probá de nuevo.",
  );
}

// El detalle sale hacia un lado y el formulario entra del otro: se entiende
// que es el mismo movimiento, ahora para cambiarlo.
const PASO = {
  initial: (haciaAdelante: boolean) => ({
    opacity: 0,
    x: haciaAdelante ? 24 : -24,
  }),
  animate: { opacity: 1, x: 0 },
  exit: (haciaAdelante: boolean) => ({
    opacity: 0,
    x: haciaAdelante ? -24 : 24,
  }),
};

/**
 * El detalle de un movimiento, desde donde se edita o se borra. Borrar pide
 * un segundo toque en el mismo botón: evita el error de un toque sin cortar
 * el flujo con un diálogo. Editar se puede deshacer desde el aviso.
 */
export function DetalleMovimiento({
  fila,
  alCerrar,
}: {
  fila?: FilaMovimiento;
  alCerrar: () => void;
}) {
  const [editando, setEditando] = useState(false);
  const [datos, setDatos] = useState<DatosSheet>();
  const [confirmando, setConfirmando] = useState(false);
  const [error, setError] = useState<string>();
  const [borrando, empezarBorrado] = useTransition();
  const [, empezarCarga] = useTransition();

  const cerrar = () => {
    setEditando(false);
    setDatos(undefined);
    setConfirmando(false);
    setError(undefined);
    alCerrar();
  };

  const editar = () => {
    setEditando(true);
    setConfirmando(false);
    // Las cuentas y categorías al día, como en el "+".
    empezarCarga(async () => setDatos(await datosParaCargar()));
  };

  const borrar = () => {
    if (!fila) return;
    if (!confirmando) {
      setConfirmando(true);
      return;
    }
    empezarBorrado(async () => {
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
        className="mx-auto max-h-[95dvh] max-w-md overflow-x-hidden overflow-y-auto rounded-t-card pb-[calc(env(safe-area-inset-bottom)+1.5rem)]"
      >
        {fila && (
          <AnimatePresence mode="wait" initial={false} custom={editando}>
            {editando ? (
              <motion.div
                key="editar"
                custom={editando}
                variants={PASO}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={{ duration: 0.18, ease: "easeOut" }}
              >
                <SheetHeader className="flex-row items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Volver al detalle"
                    className="-ml-2 size-11"
                    onClick={() => setEditando(false)}
                  >
                    <ArrowLeft aria-hidden />
                  </Button>
                  <SheetTitle>Editar movimiento</SheetTitle>
                  <SheetDescription className="sr-only">
                    Cambiá lo que haga falta y guardá.
                  </SheetDescription>
                </SheetHeader>
                {datos ? (
                  <CargaRapida
                    datos={datos}
                    inicial={fila.edicion}
                    alGuardar={() => {
                      const original = fila.edicion;
                      cerrar();
                      avisar("Listo, cambios guardados", () =>
                        restaurar(original),
                      );
                    }}
                  />
                ) : (
                  <div
                    role="status"
                    aria-busy="true"
                    aria-label="Cargando"
                    className="mx-4 h-96 animate-pulse rounded-card bg-superficie-elevada"
                  />
                )}
              </motion.div>
            ) : (
              <motion.div
                key="detalle"
                custom={editando}
                variants={PASO}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={{ duration: 0.18, ease: "easeOut" }}
              >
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
                <div className="mx-4 mt-4 flex flex-col gap-2">
                  <Button
                    variant="outline"
                    className="h-12 w-full"
                    onClick={editar}
                  >
                    <Pencil aria-hidden />
                    Editar movimiento
                  </Button>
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
                    className="min-h-4 text-center tipo-caption text-error"
                  >
                    {error}
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </SheetContent>
    </Sheet>
  );
}
