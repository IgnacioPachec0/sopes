"use client";

import Decimal from "decimal.js";
import { Delete } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
import {
  type DatosSheet,
  type EstadoGasto,
  guardarGasto,
} from "@/app/(app)/movimientos/acciones";
import { iconoDeCategoria } from "@/components/movimientos/icono-categoria";
import { mostrar, type Tecla, teclear } from "@/components/movimientos/teclado";
import { Button } from "@/components/ui/button";
import { dinero, formatearDinero } from "@/domain/dinero";
import { cn } from "@/lib/utils";

const TECLAS: Tecla[] = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  ",",
  "0",
  "borrar",
];

const ETIQUETA =
  "tipo-caption font-semibold tracking-wide text-texto-terciario uppercase";

/** "≈ USD 12,34 al MEP de hoy", o nada si no hay cotización o monto. */
function equivalente(
  tecleado: string,
  moneda: "ARS" | "USD",
  mep?: string,
): string | undefined {
  if (!mep || !tecleado) return undefined;
  const monto = new Decimal(tecleado.replace(",", ".") || "0");
  if (monto.isZero()) return undefined;
  const otro =
    moneda === "ARS"
      ? dinero(monto.div(mep), "USD")
      : dinero(monto.times(mep), "ARS");
  return `≈ ${formatearDinero(otro, { decimales: 2 })} al MEP de hoy`;
}

/** El contenido del sheet "Nuevo movimiento": por ahora, solo gastos. */
export function CargaRapida({
  datos,
  alGuardar,
}: {
  datos: DatosSheet;
  alGuardar: () => void;
}) {
  const [tecleado, setTecleado] = useState("");
  const [cuentaId, setCuentaId] = useState(datos.cuentas[0]?.id ?? "");
  const [categoriaId, setCategoriaId] = useState("");
  const [{ error }, accion, guardando] = useActionState(
    async (previo: EstadoGasto, form: FormData) => {
      const resultado = await guardarGasto(previo, form);
      if (resultado.guardado) alGuardar();
      return resultado;
    },
    {},
  );

  if (datos.error) {
    return (
      <p role="alert" className="px-4 text-error">
        {datos.error}
      </p>
    );
  }
  if (datos.cuentas.length === 0) {
    return (
      <div className="flex flex-col gap-4 px-4">
        <p className="text-texto-secundario">
          Para cargar un gasto primero necesitás una cuenta: tu efectivo, un
          banco o una billetera.
        </p>
        <Button asChild size="lg">
          <Link href="/cuentas" onClick={alGuardar}>
            Agregar una cuenta
          </Link>
        </Button>
      </div>
    );
  }

  const moneda = datos.cuentas.find((c) => c.id === cuentaId)?.moneda ?? "ARS";
  const conMonto = /[1-9]/.test(tecleado);
  const listo = conMonto && cuentaId && categoriaId && !guardando;

  return (
    <form action={accion} className="flex flex-col gap-5 px-4">
      <input type="hidden" name="monto" value={tecleado} />

      {/* Monto */}
      <div className="flex flex-col items-center gap-1" aria-live="polite">
        <p className="flex items-baseline gap-2">
          <span className="tipo-h2 text-texto-terciario">
            {moneda === "ARS" ? "$" : "USD"}
          </span>
          <span
            className={cn(
              "tipo-display tabular-nums",
              !conMonto && "text-texto-terciario",
            )}
          >
            {mostrar(tecleado)}
          </span>
        </p>
        <p className="min-h-4 tipo-caption text-texto-terciario">
          {equivalente(tecleado, moneda, datos.mep)}
        </p>
      </div>

      {/* Cuenta: define la moneda */}
      <fieldset className="flex flex-col gap-2">
        <legend className={`${ETIQUETA} mb-2`}>Cuenta</legend>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {datos.cuentas.map((c) => (
            <label key={c.id} className="shrink-0 cursor-pointer">
              <input
                type="radio"
                name="cuenta"
                value={c.id}
                checked={cuentaId === c.id}
                onChange={() => setCuentaId(c.id)}
                className="peer sr-only"
              />
              <span className="inline-flex h-11 items-center gap-2 rounded-full border border-borde-fuerte px-4 whitespace-nowrap text-texto-secundario peer-checked:border-marca peer-checked:bg-marca/15 peer-checked:text-texto peer-focus-visible:ring-3 peer-focus-visible:ring-marca/50">
                {c.nombre}
                <span className="tipo-caption text-texto-terciario">
                  {c.moneda}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* Categoría */}
      <fieldset className="flex flex-col gap-2">
        <legend className={`${ETIQUETA} mb-2`}>Categoría</legend>
        <div className="grid grid-cols-4 gap-2">
          {datos.categorias.map((c) => {
            const Icono = iconoDeCategoria(c.nombre);
            return (
              <label key={c.id} className="cursor-pointer">
                <input
                  type="radio"
                  name="categoria"
                  value={c.id}
                  checked={categoriaId === c.id}
                  onChange={() => setCategoriaId(c.id)}
                  className="peer sr-only"
                />
                <span className="flex h-16 flex-col items-center justify-center gap-1 rounded-lg border border-borde bg-superficie px-1 text-texto-secundario peer-checked:border-marca peer-checked:bg-marca/15 peer-checked:text-texto peer-focus-visible:ring-3 peer-focus-visible:ring-marca/50 [&_svg]:text-texto-terciario peer-checked:[&_svg]:text-marca">
                  <Icono aria-hidden className="size-5" />
                  <span className="w-full text-center text-[0.625rem] leading-tight tracking-tight">
                    {c.nombre}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Teclado propio: siempre coma decimal, sin el teclado del sistema */}
      <div className="grid grid-cols-3 gap-2">
        {TECLAS.map((tecla) => (
          <button
            key={tecla}
            type="button"
            onClick={() => setTecleado((actual) => teclear(actual, tecla))}
            aria-label={tecla === "borrar" ? "Borrar" : undefined}
            className="flex h-12 items-center justify-center rounded-lg text-2xl font-semibold tabular-nums transition-colors hover:bg-superficie-elevada active:bg-superficie-elevada"
          >
            {tecla === "borrar" ? (
              <Delete aria-hidden className="size-6" />
            ) : (
              tecla
            )}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="text-error">
          {error}
        </p>
      )}

      <Button type="submit" size="lg" disabled={!listo}>
        {guardando ? "Guardando…" : "Guardar gasto"}
      </Button>
    </form>
  );
}
