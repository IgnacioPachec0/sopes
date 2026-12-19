"use client";

import { WifiOff } from "lucide-react";
import { useOffline } from "next/offline";
import { useSyncExternalStore } from "react";
import { cola } from "@/components/movimientos/cola";

/**
 * Aviso arriba de todo cuando no hay señal. Lo que se carga mientras tanto
 * queda esperando y Next lo manda solo al volver la conexión.
 */
export function SinSenal() {
  const sinSenal = useOffline();
  const pendientes = useSyncExternalStore(
    cola.suscribir,
    () => cola.pendientes().length,
    () => 0,
  );
  if (!sinSenal) return null;
  return (
    <div
      role="status"
      className="sticky top-0 z-40 flex items-center justify-center gap-2 bg-superficie-elevada px-4 pt-[calc(env(safe-area-inset-top)+0.5rem)] pb-2 text-sm font-semibold text-texto-secundario"
    >
      <WifiOff aria-hidden className="size-4 shrink-0 text-advertencia" />
      {pendientes === 0
        ? "Sin señal. Lo que cargues se manda cuando vuelva."
        : pendientes === 1
          ? "Sin señal. 1 movimiento espera para mandarse."
          : `Sin señal. ${pendientes} movimientos esperan para mandarse.`}
    </div>
  );
}
