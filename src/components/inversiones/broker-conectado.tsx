"use client";

import { CircleAlert, CircleCheck } from "lucide-react";
import { useTransition } from "react";
import { desconectar } from "@/app/(app)/inversiones/acciones";
import { avisar } from "@/components/avisos";
import { Button } from "@/components/ui/button";

/** La conexión ya hecha: su estado y cómo desconectarla. */
export function BrokerConectado({
  brokerId,
  nombre,
  rechazada,
  desde,
}: {
  brokerId: string;
  nombre: string;
  /** El broker dejó de aceptar las claves. */
  rechazada: boolean;
  /** "18 dic", ya formateado. */
  desde: string;
}) {
  const [desconectando, empezar] = useTransition();
  const Icono = rechazada ? CircleAlert : CircleCheck;

  return (
    <section
      aria-label={`Conexión con ${nombre}`}
      className="rounded-card border border-borde bg-superficie p-5"
    >
      <p className="tipo-caption font-semibold tracking-wide text-texto-terciario uppercase">
        Cartera {nombre}
      </p>
      <p
        className={`mt-3 flex items-center gap-2 font-semibold ${rechazada ? "text-advertencia" : "text-marca"}`}
      >
        <Icono aria-hidden className="size-5" />
        {rechazada
          ? `${nombre} ya no acepta tus claves`
          : `Conectada desde el ${desde}`}
      </p>
      <p className="mt-1 text-texto-secundario">
        {rechazada
          ? "Desconectala y cargá las claves nuevas."
          : "Tus posiciones van a aparecer acá cuando termine la primera sincronización."}
      </p>
      <Button
        variant="ghost"
        className="mt-3 -ml-2 h-11 px-2 text-texto-secundario"
        disabled={desconectando}
        onClick={() =>
          empezar(async () => {
            const { error } = await desconectar(brokerId);
            avisar(error ?? `${nombre} quedó desconectado`);
          })
        }
      >
        {desconectando ? "Desconectando…" : `Desconectar ${nombre}`}
      </Button>
    </section>
  );
}
