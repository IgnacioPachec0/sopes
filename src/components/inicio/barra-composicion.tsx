"use client";

import { motion } from "motion/react";

/**
 * Líquido e invertido como una barra partida. Los tramos crecen desde la
 * izquierda con un resorte corto: se entiende la proporción de un vistazo.
 */
export function BarraComposicion({
  liquido,
  invertido,
}: {
  liquido: { porcentaje: number; monto: string };
  invertido: { porcentaje: number; monto: string };
}) {
  const tramos = [
    { ...liquido, nombre: "Líquido", color: "bg-[#10B981]" },
    { ...invertido, nombre: "Invertido", color: "bg-[#6366F1]" },
  ].filter((t) => t.porcentaje > 0);

  return (
    <div className="mt-5">
      <div aria-hidden className="flex h-2 gap-1">
        {tramos.map((t, i) => (
          <motion.div
            key={t.nombre}
            className={`h-full rounded-full ${t.color}`}
            initial={{ width: 0 }}
            animate={{ width: `${t.porcentaje}%` }}
            transition={{
              delay: 0.3 + i * 0.1,
              type: "spring",
              stiffness: 120,
              damping: 20,
            }}
          />
        ))}
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-3">
        {[
          { ...liquido, nombre: "Líquido", color: "bg-[#10B981]" },
          { ...invertido, nombre: "Invertido", color: "bg-[#6366F1]" },
        ].map((t) => (
          <div key={t.nombre}>
            <dt className="flex items-center gap-1.5 tipo-caption text-texto-terciario">
              <span
                aria-hidden
                className={`size-[7px] rounded-full ${t.color}`}
              />
              {t.nombre} · {Math.round(t.porcentaje)}%
            </dt>
            <dd className="font-semibold tabular-nums">{t.monto}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
