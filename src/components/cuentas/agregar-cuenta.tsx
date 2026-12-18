"use client";

import { Plus } from "lucide-react";
import { useActionState, useState } from "react";
import { agregarCuenta, type EstadoAlta } from "@/app/(app)/cuentas/acciones";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { TipoCuenta } from "@/domain/cuenta";
import type { Moneda } from "@/domain/dinero";

const TIPOS: { valor: TipoCuenta; etiqueta: string }[] = [
  { valor: "banco", etiqueta: "Banco" },
  { valor: "billetera", etiqueta: "Billetera" },
  { valor: "efectivo", etiqueta: "Efectivo" },
  { valor: "inversion", etiqueta: "Broker" },
];

const MONEDAS: { valor: Moneda; etiqueta: string }[] = [
  { valor: "ARS", etiqueta: "Pesos (ARS)" },
  { valor: "USD", etiqueta: "Dólares (USD)" },
];

const ETIQUETA =
  "tipo-caption font-semibold tracking-wide text-texto-terciario uppercase";
const CAMPO =
  "h-12 w-full rounded-lg border border-borde-fuerte bg-superficie px-4 text-texto outline-none placeholder:text-texto-terciario focus-visible:border-marca focus-visible:ring-3 focus-visible:ring-marca/50";

/** Botón "Agregar cuenta" y el sheet con su formulario. */
export function AgregarCuenta() {
  const [abierto, setAbierto] = useState(false);
  const [nombre, setNombre] = useState("");
  const [moneda, setMoneda] = useState<Moneda>("ARS");
  const [{ error }, accion, guardando] = useActionState(
    async (previo: EstadoAlta, datos: FormData) => {
      const resultado = await agregarCuenta(previo, datos);
      // Guardada: el sheet se cierra y queda limpio para la próxima.
      if (resultado.creada) {
        setAbierto(false);
        setNombre("");
        setMoneda("ARS");
      }
      return resultado;
    },
    {},
  );

  return (
    <Sheet open={abierto} onOpenChange={setAbierto}>
      <SheetTrigger asChild>
        <Button variant="link" className="h-11 px-0">
          <Plus aria-hidden />
          Agregar cuenta
        </Button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="mx-auto max-w-md rounded-t-card pb-[calc(env(safe-area-inset-bottom)+1.5rem)]"
      >
        <SheetHeader>
          <SheetTitle>Agregar cuenta</SheetTitle>
          <SheetDescription className="sr-only">
            Nombre, tipo, moneda y saldo inicial de la cuenta nueva.
          </SheetDescription>
        </SheetHeader>
        <form action={accion} className="flex flex-col gap-5 px-4">
          <div className="flex flex-col gap-2">
            <label htmlFor="nombre" className={ETIQUETA}>
              Nombre
            </label>
            <input
              id="nombre"
              name="nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej.: Brubank, Naranja X"
              autoComplete="off"
              maxLength={60}
              required
              className={CAMPO}
            />
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className={`${ETIQUETA} mb-2`}>Tipo</legend>
            <div className="flex flex-wrap gap-2">
              {TIPOS.map(({ valor, etiqueta }, i) => (
                <label key={valor} className="cursor-pointer">
                  <input
                    type="radio"
                    name="tipo"
                    value={valor}
                    defaultChecked={i === 0}
                    className="peer sr-only"
                  />
                  <span className="inline-flex h-11 items-center rounded-full border border-borde-fuerte px-4 text-texto-secundario peer-checked:border-marca peer-checked:bg-marca/15 peer-checked:text-texto peer-focus-visible:ring-3 peer-focus-visible:ring-marca/50">
                    {etiqueta}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="flex flex-col gap-2">
            <legend className={`${ETIQUETA} mb-2`}>Moneda</legend>
            <div className="grid grid-cols-2 gap-1 rounded-lg border border-borde bg-superficie p-1">
              {MONEDAS.map(({ valor, etiqueta }) => (
                <label key={valor} className="cursor-pointer">
                  <input
                    type="radio"
                    name="moneda"
                    value={valor}
                    checked={moneda === valor}
                    onChange={() => setMoneda(valor)}
                    className="peer sr-only"
                  />
                  <span className="flex h-10 items-center justify-center rounded-md text-texto-secundario peer-checked:bg-superficie-elevada peer-checked:font-semibold peer-checked:text-texto peer-focus-visible:ring-3 peer-focus-visible:ring-marca/50">
                    {etiqueta}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="flex flex-col gap-2">
            <label htmlFor="saldo" className={ETIQUETA}>
              Saldo inicial
            </label>
            <div className="relative">
              <span
                aria-hidden
                className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-texto-terciario"
              >
                {moneda === "ARS" ? "$" : "USD"}
              </span>
              <input
                id="saldo"
                name="saldo"
                inputMode="decimal"
                placeholder="0"
                autoComplete="off"
                className={`${CAMPO} tabular-nums ${moneda === "ARS" ? "pl-9" : "pl-14"}`}
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="text-error">
              {error}
            </p>
          )}

          <Button
            type="submit"
            size="lg"
            disabled={guardando || !nombre.trim()}
          >
            {guardando ? "Guardando…" : "Agregar cuenta"}
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
