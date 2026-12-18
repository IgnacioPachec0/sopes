import {
  ArrowLeftRight,
  Bike,
  Briefcase,
  Car,
  Clapperboard,
  HeartPulse,
  type LucideIcon,
  Martini,
  Shapes,
  ShoppingCart,
  Tag,
  Zap,
} from "lucide-react";
import { createElement } from "react";
import { cn } from "@/lib/utils";

// Las 9 categorías que se crean al registrarse. Las nuevas usan Tag.
const ICONOS: Record<string, LucideIcon> = {
  Supermercado: ShoppingCart,
  Delivery: Bike,
  Salidas: Martini,
  Auto: Car,
  Servicios: Zap,
  Suscripciones: Clapperboard,
  Salud: HeartPulse,
  Sueldo: Briefcase,
  Otros: Shapes,
};

export function iconoDeCategoria(nombre: string): LucideIcon {
  return ICONOS[nombre] ?? Tag;
}

// Los colores del prototipo para cada categoría; las nuevas, en gris.
const COLORES: Record<string, string> = {
  Supermercado: "bg-[#10b981]/12 text-[#10b981]",
  Sueldo: "bg-[#10b981]/12 text-[#10b981]",
  Delivery: "bg-[#fb923c]/12 text-[#fb923c]",
  Auto: "bg-[#38bdf8]/12 text-[#38bdf8]",
  Suscripciones: "bg-[#a78bfa]/12 text-[#a78bfa]",
  Salidas: "bg-[#f472b6]/12 text-[#f472b6]",
  Salud: "bg-[#fb7185]/12 text-[#fb7185]",
  Servicios: "bg-[#facc15]/12 text-[#facc15]",
};

export const COLOR_NEUTRO = "bg-[#94a3b8]/12 text-[#94a3b8]";

export function colorDeCategoria(nombre: string): string {
  return COLORES[nombre] ?? COLOR_NEUTRO;
}

/** El círculo de color con el ícono de la categoría, o de transferencia. */
export function IconoMovimiento({
  categoria,
  transferencia = false,
}: {
  categoria?: string;
  transferencia?: boolean;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-[33px] shrink-0 items-center justify-center rounded-full",
        transferencia ? COLOR_NEUTRO : colorDeCategoria(categoria ?? ""),
      )}
    >
      {createElement(
        transferencia ? ArrowLeftRight : iconoDeCategoria(categoria ?? ""),
        { className: "size-[18px]", strokeWidth: 1.75 },
      )}
    </span>
  );
}
