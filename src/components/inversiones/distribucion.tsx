"use client";

import { motion, useReducedMotion } from "motion/react";

/** Violetas e índigos, como en el prototipo; el Cash, más claro. */
const COLORES = [
  "#4F46E5",
  "#6366F1",
  "#8B5CF6",
  "#A78BFA",
  "#7C3AED",
  "#C4B5FD",
];
const COLOR_CASH = "#E0E7FF";

/**
 * La dona por tipo de activo. Cada tramo se dibuja con un resorte corto y en
 * orden, así se lee de mayor a menor.
 */
export function Distribucion({
  clases,
}: {
  clases: { clase: string; proporcion: number }[];
}) {
  const reducir = useReducedMotion();
  const RADIO = 40;
  const CIRCUNFERENCIA = 2 * Math.PI * RADIO;
  // Un hueco chico entre tramos, salvo que haya uno solo.
  const hueco = clases.length > 1 ? 2.5 : 0;
  const colorDe = (clase: string, i: number) =>
    clase === "Cash" ? COLOR_CASH : COLORES[i % COLORES.length]!;

  const tramos = clases.map(({ clase, proporcion }, i) => {
    const previas = clases
      .slice(0, i)
      .reduce((total, c) => total + c.proporcion, 0);
    return {
      clase,
      largo: Math.max(0, proporcion * CIRCUNFERENCIA - hueco),
      inicio: previas * CIRCUNFERENCIA,
      color: colorDe(clase, i),
    };
  });

  return (
    <section
      aria-labelledby="titulo-distribucion"
      className="rounded-card border border-borde bg-superficie p-5"
    >
      <h2 id="titulo-distribucion" className="font-heading text-lg font-bold">
        Distribución{" "}
        <span className="tipo-caption font-normal text-texto-terciario">
          por tipo de activo
        </span>
      </h2>
      <div className="mt-4 flex items-center gap-6">
        <div className="relative size-32 shrink-0">
          <svg
            viewBox="0 0 100 100"
            className="size-full -rotate-90"
            aria-hidden
          >
            <circle
              cx="50"
              cy="50"
              r={RADIO}
              fill="none"
              strokeWidth="14"
              className="stroke-superficie-elevada"
            />
            {tramos.map((t, i) => (
              <motion.circle
                key={t.clase}
                cx="50"
                cy="50"
                r={RADIO}
                fill="none"
                stroke={t.color}
                strokeWidth="14"
                strokeDashoffset={-t.inicio}
                initial={{
                  strokeDasharray: reducir
                    ? `${t.largo} ${CIRCUNFERENCIA}`
                    : `0 ${CIRCUNFERENCIA}`,
                }}
                animate={{ strokeDasharray: `${t.largo} ${CIRCUNFERENCIA}` }}
                transition={{
                  delay: 0.15 + i * 0.08,
                  type: "spring",
                  stiffness: 90,
                  damping: 20,
                }}
              />
            ))}
          </svg>
          <p className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-heading text-2xl font-extrabold">
              {clases.length}
            </span>
            <span className="tipo-caption text-texto-terciario">
              {clases.length === 1 ? "clase" : "clases"}
            </span>
          </p>
        </div>
        <ul className="flex min-w-0 flex-1 flex-col gap-2">
          {clases.map(({ clase, proporcion }, i) => (
            <li key={clase} className="flex items-center gap-2 tipo-body-sm">
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-sm"
                style={{ backgroundColor: colorDe(clase, i) }}
              />
              <span className="flex-1 truncate">{clase}</span>
              <span className="font-semibold tabular-nums">
                {Math.round(proporcion * 100)}%
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
