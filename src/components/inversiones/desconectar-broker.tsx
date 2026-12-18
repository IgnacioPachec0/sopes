"use client";

import { useTransition } from "react";
import { desconectar } from "@/app/(app)/inversiones/acciones";
import { avisar } from "@/components/avisos";
import { Button } from "@/components/ui/button";

export function DesconectarBroker({
  brokerId,
  nombre,
}: {
  brokerId: string;
  nombre: string;
}) {
  const [desconectando, empezar] = useTransition();
  return (
    <Button
      variant="ghost"
      className="h-11 w-full text-texto-terciario"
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
  );
}
