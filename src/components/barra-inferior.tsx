"use client";

import {
  ArrowLeftRight,
  House,
  type LucideIcon,
  TrendingUp,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BotonAgregar } from "@/components/boton-agregar";
import { cn } from "@/lib/utils";

type Pestana = {
  href: "/" | "/movimientos" | "/inversiones" | "/cuentas";
  etiqueta: string;
  icono: LucideIcon;
};

const IZQUIERDA: Pestana[] = [
  { href: "/", etiqueta: "Inicio", icono: House },
  { href: "/movimientos", etiqueta: "Movimientos", icono: ArrowLeftRight },
];

const DERECHA: Pestana[] = [
  { href: "/inversiones", etiqueta: "Inversiones", icono: TrendingUp },
  { href: "/cuentas", etiqueta: "Cuentas", icono: Wallet },
];

export function BarraInferior() {
  const pathname = usePathname();

  const enlace = ({ href, etiqueta, icono: Icono }: Pestana) => {
    const activa =
      pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

    return (
      <Link
        key={href}
        href={href}
        aria-current={activa ? "page" : undefined}
        className={cn(
          "flex min-h-16 flex-col items-center justify-center gap-1 rounded-lg text-texto-terciario transition-colors hover:text-texto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-marca",
          activa && "text-marca hover:text-marca",
        )}
      >
        <Icono aria-hidden className="size-6" />
        <span className={cn("tipo-caption", activa && "font-semibold")}>
          {etiqueta}
        </span>
      </Link>
    );
  };

  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-borde bg-superficie pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto grid max-w-md grid-cols-5 px-1">
        {IZQUIERDA.map(enlace)}
        <div className="flex justify-center">
          <BotonAgregar />
        </div>
        {DERECHA.map(enlace)}
      </div>
    </nav>
  );
}
