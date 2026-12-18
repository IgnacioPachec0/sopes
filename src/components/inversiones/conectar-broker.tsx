"use client";

import { KeyRound, LockKeyhole, ShieldCheck } from "lucide-react";
import { useState, useTransition } from "react";
import { conectar } from "@/app/(app)/inversiones/acciones";
import { avisar } from "@/components/avisos";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export interface Campo {
  clave: string;
  etiqueta: string;
}

const ETIQUETA =
  "tipo-caption font-semibold tracking-wide text-texto-terciario uppercase";
const CAMPO =
  "h-12 w-full rounded-lg border border-borde-fuerte bg-superficie px-4 font-mono text-sm text-texto outline-none placeholder:font-sans placeholder:text-texto-terciario focus-visible:border-marca focus-visible:ring-3 focus-visible:ring-marca/50";

/**
 * Tarjeta "Conectá PPI" y el sheet donde se pegan las claves. Las claves viven
 * solo en este estado y viajan una vez al servidor; nunca vuelven.
 */
export function ConectarBroker({
  brokerId,
  nombre,
  campos,
  dondeEstan,
}: {
  brokerId: string;
  nombre: string;
  campos: Campo[];
  /** Dónde encuentra las claves en la web del broker. */
  dondeEstan: string;
}) {
  const vacio = () => Object.fromEntries(campos.map((c) => [c.clave, ""]));
  const [abierto, setAbierto] = useState(false);
  const [valores, setValores] = useState<Record<string, string>>(vacio);
  const [error, setError] = useState<string>();
  const [validando, empezar] = useTransition();
  const completo = campos.every((c) => valores[c.clave]?.trim());

  const cambiarAbierto = (abrir: boolean) => {
    setAbierto(abrir);
    // Al cerrar, las claves se borran de la pantalla.
    if (!abrir) {
      setValores(vacio());
      setError(undefined);
    }
  };

  const enviar = (evento: React.FormEvent) => {
    evento.preventDefault();
    setError(undefined);
    empezar(async () => {
      const resultado = await conectar(brokerId, valores);
      if (resultado.conectado) {
        cambiarAbierto(false);
        avisar(`Listo, ${nombre} quedó conectado`);
      } else {
        setError(resultado.error);
      }
    });
  };

  return (
    <section
      aria-labelledby="titulo-conectar"
      className="rounded-card border border-borde bg-superficie p-5"
    >
      <span className="mb-4 flex size-11 items-center justify-center rounded-full bg-inversiones/15 text-inversiones">
        <KeyRound aria-hidden className="size-5" />
      </span>
      <h2 id="titulo-conectar" className="font-heading text-lg font-bold">
        Conectá tu cuenta de {nombre}
      </h2>
      <p className="mt-1 text-texto-secundario">
        Tus posiciones y movimientos se actualizan solos y entran en tu
        patrimonio. Sopes solo lee: no puede operar ni mover plata.
      </p>

      <Sheet open={abierto} onOpenChange={cambiarAbierto}>
        <SheetTrigger asChild>
          <Button size="lg" className="mt-5 w-full">
            Conectar {nombre}
          </Button>
        </SheetTrigger>
        <SheetContent
          side="bottom"
          className="mx-auto max-h-[92dvh] max-w-md overflow-y-auto rounded-t-card pb-[calc(env(safe-area-inset-bottom)+1.5rem)]"
        >
          <SheetHeader>
            <SheetTitle>Conectar {nombre}</SheetTitle>
            <SheetDescription>{dondeEstan}</SheetDescription>
          </SheetHeader>
          <form onSubmit={enviar} className="flex flex-col gap-5 px-4">
            {campos.map(({ clave, etiqueta }) => (
              <div key={clave} className="flex flex-col gap-2">
                <label htmlFor={`clave-${clave}`} className={ETIQUETA}>
                  {etiqueta}
                </label>
                <input
                  id={`clave-${clave}`}
                  type="password"
                  value={valores[clave] ?? ""}
                  onChange={(e) =>
                    setValores((v) => ({ ...v, [clave]: e.target.value }))
                  }
                  placeholder="Pegala acá"
                  autoComplete="off"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  required
                  className={CAMPO}
                />
              </div>
            ))}

            <p className="flex gap-2 tipo-caption text-texto-terciario">
              <ShieldCheck aria-hidden className="size-4 shrink-0 text-marca" />
              Primero las probamos con {nombre}. Si andan, se guardan cifradas y
              no se vuelven a mostrar: para cambiarlas, las cargás de nuevo.
            </p>

            {error && (
              <p role="alert" className="text-error">
                {error}
              </p>
            )}

            <Button type="submit" size="lg" disabled={validando || !completo}>
              <LockKeyhole aria-hidden />
              {validando ? `Probando con ${nombre}…` : "Conectar"}
            </Button>
          </form>
        </SheetContent>
      </Sheet>
    </section>
  );
}
