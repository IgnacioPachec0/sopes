"use client";

import { Check, Undo2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";

interface Aviso {
  id: number;
  texto: string;
  /** Si está, el aviso muestra "Deshacer". */
  deshacer?: () => void;
}

/** El aviso dura lo justo para tocar "Deshacer" sin estorbar. */
const DURACION = 5000;

// Un solo aviso a la vez, guardado fuera de React: así cualquier pantalla
// (el "+", el detalle de un movimiento) puede avisar sin pasar props.
let actual: Aviso | undefined;
let temporizador: ReturnType<typeof setTimeout> | undefined;
const oyentes = new Set<() => void>();
const cambiar = (aviso?: Aviso) => {
  actual = aviso;
  oyentes.forEach((oir) => oir());
};

export function avisar(texto: string, deshacer?: () => void) {
  clearTimeout(temporizador);
  cambiar({ id: Date.now(), texto, deshacer });
  temporizador = setTimeout(() => cambiar(undefined), DURACION);
}

const suscribir = (oir: () => void) => {
  oyentes.add(oir);
  return () => oyentes.delete(oir);
};

/** Dónde aparecen los avisos: arriba de la barra inferior. */
export function Avisos() {
  const aviso = useSyncExternalStore(
    suscribir,
    () => actual,
    () => undefined,
  );
  return (
    // role=status: lo lee el lector de pantalla sin interrumpir.
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+6rem)] z-40 mx-auto flex max-w-md justify-center px-5"
    >
      <AnimatePresence mode="popLayout">
        {aviso && (
          <motion.div
            key={aviso.id}
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ type: "spring", stiffness: 500, damping: 32 }}
            className="pointer-events-auto flex w-full items-center gap-3 rounded-lg border border-borde-fuerte bg-superficie-elevada py-2 pr-2 pl-4 shadow-lg"
          >
            <Check aria-hidden className="size-5 shrink-0 text-marca" />
            <p className="flex-1">{aviso.texto}</p>
            {aviso.deshacer && (
              <Button
                variant="ghost"
                className="h-11 text-marca"
                onClick={aviso.deshacer}
              >
                <Undo2 aria-hidden />
                Deshacer
              </Button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
