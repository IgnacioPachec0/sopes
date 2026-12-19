"use client";

import { useOffline } from "next/offline";
import { useEffect } from "react";
import { avisar } from "@/components/avisos";
import { cola } from "@/components/movimientos/cola";
import { enviarPendientes } from "@/components/movimientos/guardar-carga";

const plural = (n: number, uno: string, varios: string) =>
  n === 1 ? uno : varios.replace("#", String(n));

/**
 * Manda lo que quedó en la cola: al abrir la app y cada vez que vuelve la
 * señal. Avisa cuántos salieron y cuántos el servidor no aceptó.
 */
export function EnviarPendientes() {
  const offline = useOffline();

  useEffect(() => {
    if (offline) return;
    const enviar = async () => {
      if (cola.pendientes().length === 0) return;
      const { guardadas, rechazadas } = await enviarPendientes();
      if (rechazadas > 0) {
        avisar(
          plural(
            rechazadas,
            "Un movimiento cargado sin señal no se pudo guardar. Cargalo de nuevo.",
            "# movimientos cargados sin señal no se pudieron guardar. Cargalos de nuevo.",
          ),
        );
      } else if (guardadas > 0) {
        avisar(
          plural(
            guardadas,
            "Listo, se mandó lo que cargaste sin señal",
            "Listo, se mandaron los # movimientos que cargaste sin señal",
          ),
        );
      }
    };
    void enviar();
    window.addEventListener("online", enviar);
    return () => window.removeEventListener("online", enviar);
  }, [offline]);

  return null;
}
