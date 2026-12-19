import { cn } from "@/lib/utils";

/** Tres puntos: el actual se estira, como en los onboardings de iOS. */
export function Progreso({ paso, total }: { paso: number; total: number }) {
  return (
    <div
      role="progressbar"
      aria-label="Bienvenida"
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={paso}
      aria-valuetext={`Paso ${paso} de ${total}`}
      className="flex justify-center gap-1.5"
    >
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={cn(
            "h-1.5 rounded-full transition-all duration-300",
            i + 1 === paso ? "w-6 bg-marca" : "w-1.5 bg-borde-fuerte",
          )}
        />
      ))}
    </div>
  );
}
