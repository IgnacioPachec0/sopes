"use client";

import { motion } from "motion/react";
import { useId } from "react";

const ANCHO = 255;
const ALTO = 80;
const MARGEN = 6;

/**
 * Curva suave por los puntos (Catmull-Rom pasado a Bézier): se lee como una
 * tendencia, sin los picos de una poligonal.
 */
function curva(puntos: [number, number][]): string {
  const [primero] = puntos;
  if (!primero) return "";
  let d = `M${primero[0]},${primero[1]}`;
  for (let i = 0; i < puntos.length - 1; i++) {
    const p0 = puntos[i - 1] ?? puntos[i]!;
    const p1 = puntos[i]!;
    const p2 = puntos[i + 1]!;
    const p3 = puntos[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
  }
  return d;
}

/**
 * La evolución del patrimonio. La línea se dibuja de izquierda a derecha al
 * aparecer, como quien traza el camino recorrido; el último punto late.
 */
export function GraficoPatrimonio({
  valores,
  meses,
  descripcion,
}: {
  valores: number[];
  /** "Jul", "Ago"…, uno por valor. */
  meses: string[];
  /** Para lectores de pantalla: qué muestra el gráfico. */
  descripcion: string;
}) {
  const id = useId().replace(/:/g, "");
  const min = Math.min(...valores);
  const max = Math.max(...valores);
  const rango = max - min || 1;
  const puntos = valores.map((v, i): [number, number] => [
    (i / Math.max(1, valores.length - 1)) * ANCHO,
    MARGEN + (1 - (v - min) / rango) * (ALTO - MARGEN * 2),
  ]);
  const linea = curva(puntos);
  const ultimo = puntos.at(-1);

  return (
    <figure className="mt-5">
      <div className="relative">
        <svg
          viewBox={`0 0 ${ANCHO} ${ALTO}`}
          preserveAspectRatio="none"
          className="h-20 w-full overflow-visible"
          role="img"
          aria-label={descripcion}
        >
          <defs>
            <linearGradient id={`relleno-${id}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#10B981" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0.15, 0.5, 0.85].map((y) => (
            <line
              key={y}
              x1="0"
              x2={ANCHO}
              y1={ALTO * y}
              y2={ALTO * y}
              stroke="#1E293B"
              strokeDasharray="2 4"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <motion.path
            d={`${linea} L${ANCHO},${ALTO} L0,${ALTO} Z`}
            fill={`url(#relleno-${id})`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.6 }}
          />
          <motion.path
            d={linea}
            fill="none"
            stroke="#10B981"
            strokeWidth="2"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.1, ease: [0.33, 1, 0.68, 1] }}
          />
        </svg>
        {ultimo && (
          // El punto va en HTML para que no se deforme con el SVG estirado.
          <motion.span
            aria-hidden
            className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-superficie bg-[#10B981] shadow-[0_0_0_4px_rgba(16,185,129,0.18)]"
            style={{
              left: `${(ultimo[0] / ANCHO) * 100}%`,
              top: `${(ultimo[1] / ALTO) * 100}%`,
            }}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{
              delay: 1,
              type: "spring",
              stiffness: 400,
              damping: 18,
            }}
          />
        )}
      </div>
      <figcaption className="mt-2 flex justify-between">
        {meses.map((mes, i) => (
          <span
            key={mes}
            className={
              i === meses.length - 1
                ? "tipo-caption font-semibold text-texto-secundario"
                : "tipo-caption text-texto-terciario"
            }
          >
            {mes}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
