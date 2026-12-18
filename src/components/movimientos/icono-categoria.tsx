import {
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
