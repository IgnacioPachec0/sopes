"use client";

import { motion } from "motion/react";
import type { EstadoPresupuesto } from "@/domain/presupuesto";
import {
  EditorPresupuestos,
  type CategoriaEditable,
} from "./editor-presupuestos";

export interface FilaPresupuesto {
  categoriaId: string;
  nombre: string;
  /** "USD 310", en la moneda elegida. */
  gastado: string;
  /** "400", sin la moneda: se lee "USD 310 / 400". */
  tope: string;
  proporcion: number;
  estado: EstadoPresupuesto;
  /** Solo si se pasó: "USD 16". */
  exceso?: string;
}

const COLOR: Record<EstadoPresupuesto, { barra: string; texto: string }> = {
  saludable: { barra: "bg-[#10B981]", texto: "text-marca" },
  cerca: { barra: "bg-[#F59E0B]", texto: "text-[#FBBF24]" },
  excedido: { barra: "bg-[#f87171]", texto: "text-[#fca5a5]" },
};

const leyenda = (f: FilaPresupuesto) =>
  f.estado === "excedido"
    ? `Te pasaste por ${f.exceso}`
    : f.estado === "cerca"
      ? "Cerca del límite"
      : "Saludable";

/** Los topes del mes, con barras que se llenan al entrar. */
export function Presupuestos({
  filas,
  categorias,
  sugerencia,
}: {
  filas: FilaPresupuesto[];
  categorias: CategoriaEditable[];
  /** Para el estado vacío: la categoría donde más se gastó el mes pasado. */
  sugerencia?: { nombre: string; gastado: string };
}) {
  return (
    <section aria-labelledby="presupuestos" className="mt-6">
      <div className="mb-3 flex items-center justify-between">
        <h2 id="presupuestos" className="font-heading text-lg font-extrabold">
          Presupuestos
        </h2>
        {filas.length > 0 && (
          <EditorPresupuestos categorias={categorias} etiqueta="Editar" />
        )}
      </div>

      {filas.length === 0 ? (
        <div className="rounded-card border border-dashed border-borde-fuerte p-5">
          <p className="font-semibold">Poné un tope a lo que más gastás.</p>
          <p className="mt-1 tipo-body-sm text-texto-secundario">
            {sugerencia
              ? `El mes pasado se fueron ${sugerencia.gastado} en ${sugerencia.nombre}. Te avisamos antes de pasarte.`
              : "Te avisamos cuando estés cerca de pasarte."}
          </p>
          <div className="mt-4">
            <EditorPresupuestos
              categorias={categorias}
              etiqueta="Definir topes"
              destacado
            />
          </div>
        </div>
      ) : (
        <ul className="flex flex-col gap-4 rounded-card border border-borde bg-superficie p-5">
          {filas.map((f, i) => {
            const color = COLOR[f.estado];
            return (
              <li key={f.categoriaId}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate font-semibold">{f.nombre}</span>
                  <span className="shrink-0 tabular-nums">
                    <span className="font-semibold">{f.gastado}</span>
                    <span className="text-texto-terciario"> / {f.tope}</span>
                  </span>
                </div>
                <div
                  aria-hidden
                  className="relative mt-2 h-2 overflow-hidden rounded-full bg-superficie-elevada"
                >
                  <motion.div
                    className={`h-full rounded-full ${color.barra}`}
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(f.proporcion, 1) * 100}%` }}
                    transition={{
                      delay: 0.15 + i * 0.08,
                      duration: 0.6,
                      ease: [0.33, 1, 0.68, 1],
                    }}
                  />
                  {f.estado === "excedido" && (
                    // Hasta la marca era el tope: lo que sigue es lo que te pasaste.
                    <motion.span
                      className="absolute inset-y-0 w-0.5 bg-fondo"
                      style={{ left: `${(1 / f.proporcion) * 100}%` }}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.75 + i * 0.08 }}
                    />
                  )}
                </div>
                <p className={`mt-1.5 tipo-caption ${color.texto}`}>
                  {leyenda(f)}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
