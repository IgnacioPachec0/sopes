"use client";

import { Check, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import type { DatosSheet } from "@/app/(app)/movimientos/acciones";
import { IconoMovimiento } from "@/components/movimientos/icono-categoria";
import { mostrar } from "@/components/movimientos/teclado";
import { cn } from "@/lib/utils";

type Plantilla = DatosSheet["plantillas"][number];

/**
 * Los atajos arriba del formulario. Con monto, un toque lo guarda; sin
 * monto, completa todo y solo falta escribirlo. "Editar" deja quitarlos.
 */
export function Atajos({
  plantillas,
  categorias,
  simboloDe,
  usando,
  alUsar,
  alBorrar,
}: {
  plantillas: Plantilla[];
  categorias: DatosSheet["categorias"];
  /** "$" o "USD", según la cuenta del atajo. */
  simboloDe: (cuentaId: string) => string;
  /** El atajo que se está guardando, para mostrarlo ocupado. */
  usando?: string;
  alUsar: (plantilla: Plantilla) => void;
  alBorrar: (id: string) => void;
}) {
  const [editando, setEditando] = useState(false);
  const nombreCategoria = new Map(categorias.map((c) => [c.id, c.nombre]));

  return (
    <section aria-labelledby="atajos" className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h3
          id="atajos"
          className="tipo-caption font-semibold tracking-wide text-texto-terciario uppercase"
        >
          Atajos
        </h3>
        <button
          type="button"
          onClick={() => setEditando((e) => !e)}
          className="-mr-2 flex h-9 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-marca"
        >
          {editando ? (
            <>
              <Check aria-hidden className="size-4" /> Listo
            </>
          ) : (
            "Editar"
          )}
        </button>
      </div>
      <motion.ul layout className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        <AnimatePresence mode="popLayout" initial={false}>
          {plantillas.map((p) => {
            const ocupado = usando === p.id;
            return (
              <motion.li
                key={p.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="shrink-0"
              >
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  disabled={Boolean(usando)}
                  onClick={() => (editando ? alBorrar(p.id) : alUsar(p))}
                  aria-label={
                    editando
                      ? `Quitar el atajo ${p.nombre}`
                      : p.monto
                        ? `Cargar ${p.nombre}: ${simboloDe(p.cuentaId)} ${mostrar(p.monto)}`
                        : `Completar con ${p.nombre}`
                  }
                  className={cn(
                    "flex h-14 items-center gap-2.5 rounded-2xl border border-borde-fuerte bg-superficie pr-4 pl-2.5 text-left transition-colors",
                    editando
                      ? "border-dashed"
                      : "hover:border-marca/60 active:border-marca",
                    ocupado && "border-marca bg-marca/10",
                  )}
                >
                  <IconoMovimiento
                    categoria={nombreCategoria.get(p.categoriaId)}
                  />
                  <span className="flex flex-col leading-tight">
                    <span className="font-semibold whitespace-nowrap">
                      {p.nombre}
                    </span>
                    <span className="tipo-caption whitespace-nowrap text-texto-terciario tabular-nums">
                      {ocupado
                        ? "Guardando…"
                        : p.monto
                          ? `${simboloDe(p.cuentaId)} ${mostrar(p.monto)}`
                          : "Escribís el monto"}
                    </span>
                  </span>
                  {editando && (
                    <X aria-hidden className="size-4 text-texto-terciario" />
                  )}
                </motion.button>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </motion.ul>
    </section>
  );
}
