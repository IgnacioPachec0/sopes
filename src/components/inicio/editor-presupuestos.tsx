"use client";

import NumberFlow from "@number-flow/react";
import { Plus, SlidersHorizontal } from "lucide-react";
import { useActionState, useState } from "react";
import {
  type EstadoPresupuestos,
  guardarPresupuestos,
} from "@/app/(app)/acciones-presupuestos";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { escribirMonto, leerMonto } from "@/domain/dinero";
import Decimal from "decimal.js";

export interface CategoriaEditable {
  id: string;
  nombre: string;
  /** El tope que rige hoy, en USD, escrito a la argentina ("400"). */
  tope: string;
  /** Lo gastado el mes pasado, en USD redondos: la sugerencia. */
  mesPasado?: number;
}

const aNumero = (texto: string) => {
  try {
    return texto.trim() ? leerMonto(texto).toNumber() : 0;
  } catch {
    return 0;
  }
};

/** Al salir del campo, "1234,5" pasa a "1.234,5". Si no se entiende, queda. */
const prolijo = (texto: string) => {
  try {
    return texto.trim() ? escribirMonto(leerMonto(texto)) : "";
  } catch {
    return texto;
  }
};

/**
 * Un sheet con un tope por categoría. Se guardan todos juntos; vaciar un
 * campo quita el tope. El total se actualiza mientras escribís.
 */
export function EditorPresupuestos({
  categorias,
  etiqueta,
  destacado = false,
}: {
  categorias: CategoriaEditable[];
  etiqueta: string;
  destacado?: boolean;
}) {
  const [abierto, setAbierto] = useState(false);
  const inicial = () =>
    Object.fromEntries(categorias.map((c) => [c.id, c.tope]));
  const [topes, setTopes] = useState<Record<string, string>>(inicial);
  const [{ error }, accion, guardando] = useActionState(
    async (previo: EstadoPresupuestos, datos: FormData) => {
      const resultado = await guardarPresupuestos(previo, datos);
      if (resultado.guardado) setAbierto(false);
      return resultado;
    },
    {},
  );
  const total = Object.values(topes).reduce((s, t) => s + aNumero(t), 0);

  return (
    <Sheet
      open={abierto}
      onOpenChange={(abrir) => {
        // Cada vez que se abre, arranca con lo que hay guardado.
        if (abrir) setTopes(inicial());
        setAbierto(abrir);
      }}
    >
      <SheetTrigger asChild>
        {destacado ? (
          <Button className="h-11 w-full">
            <Plus aria-hidden />
            {etiqueta}
          </Button>
        ) : (
          <Button
            variant="ghost"
            className="-mr-2 h-9 px-2 text-sm font-semibold text-marca hover:text-marca"
          >
            <SlidersHorizontal aria-hidden />
            {etiqueta}
          </Button>
        )}
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="mx-auto max-h-[90dvh] max-w-md rounded-t-card pb-[calc(env(safe-area-inset-bottom)+1.5rem)]"
      >
        <SheetHeader>
          <SheetTitle>Topes del mes</SheetTitle>
          <SheetDescription>
            Van en dólares, así no se quedan cortos con la inflación. Dejá vacío
            lo que no quieras controlar.
          </SheetDescription>
        </SheetHeader>
        <form action={accion} className="flex min-h-0 flex-col gap-4 px-4">
          <ul className="-mx-1 flex min-h-0 flex-col gap-2 overflow-y-auto px-1">
            {categorias.map((c) => (
              <li key={c.id} className="flex items-center gap-3">
                <label htmlFor={`tope-${c.id}`} className="min-w-0 flex-1 py-2">
                  <span className="block truncate font-semibold">
                    {c.nombre}
                  </span>
                  {c.mesPasado !== undefined && c.mesPasado > 0 && (
                    <span className="block tipo-caption text-texto-terciario">
                      El mes pasado: USD{" "}
                      {escribirMonto(new Decimal(c.mesPasado))}
                    </span>
                  )}
                </label>
                <div className="relative w-32 shrink-0">
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-texto-terciario"
                  >
                    USD
                  </span>
                  <input
                    id={`tope-${c.id}`}
                    name={`tope:${c.id}`}
                    value={topes[c.id] ?? ""}
                    onChange={(e) =>
                      setTopes((t) => ({ ...t, [c.id]: e.target.value }))
                    }
                    onBlur={(e) =>
                      setTopes((t) => ({
                        ...t,
                        [c.id]: prolijo(e.target.value),
                      }))
                    }
                    inputMode="decimal"
                    autoComplete="off"
                    // Un número de ejemplo se confunde con un tope ya
                    // puesto: la sugerencia va en la leyenda de al lado.
                    placeholder="Sin tope"
                    className="h-11 w-full rounded-lg border border-borde-fuerte bg-superficie pr-3 pl-12 text-right tabular-nums outline-none placeholder:text-texto-terciario/60 focus-visible:border-marca focus-visible:ring-3 focus-visible:ring-marca/50"
                  />
                </div>
              </li>
            ))}
          </ul>

          <div className="flex items-baseline justify-between border-t border-borde pt-3">
            <span className="text-texto-secundario">Total por mes</span>
            <NumberFlow
              value={total}
              locales="es-AR"
              prefix="USD "
              format={{ maximumFractionDigits: 2 }}
              className="text-lg font-semibold tabular-nums"
            />
          </div>

          {error && (
            <p role="alert" className="tipo-body-sm text-error">
              {error}
            </p>
          )}
          <Button type="submit" className="h-12" disabled={guardando}>
            {guardando ? "Guardando…" : "Guardar topes"}
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
