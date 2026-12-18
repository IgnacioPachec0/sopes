"use client";

import Decimal from "decimal.js";
import { Search } from "lucide-react";
import { type ReactNode, useState } from "react";
import { DetalleMovimiento } from "@/components/movimientos/detalle-movimiento";
import { type FilaMovimiento, sinTildes } from "@/components/movimientos/filas";
import { IconoMovimiento } from "@/components/movimientos/icono-categoria";
import { Button } from "@/components/ui/button";
import { formatearDinero, type Moneda } from "@/domain/dinero";
import { cn } from "@/lib/utils";

const FILTROS = [
  { valor: "todos", texto: "Todos" },
  { valor: "gasto", texto: "Gastos" },
  { valor: "ingreso", texto: "Ingresos" },
  { valor: "transferencia", texto: "Transferencias" },
] as const;

type Filtro = (typeof FILTROS)[number]["valor"];

interface Dia {
  fecha: string;
  nombre: string;
  filas: FilaMovimiento[];
}

/** Los movimientos ya vienen del más nuevo al más viejo: se cortan por fecha. */
function agruparPorDia(filas: FilaMovimiento[]): Dia[] {
  const dias: Dia[] = [];
  for (const fila of filas) {
    const ultimo = dias.at(-1);
    if (ultimo?.fecha === fila.fecha) ultimo.filas.push(fila);
    else dias.push({ fecha: fila.fecha, nombre: fila.dia, filas: [fila] });
  }
  return dias;
}

/** "−USD 54" o "+$ 64.000"; nada si el día no movió plata o falta el MEP. */
function totalDelDia(
  filas: FilaMovimiento[],
  moneda: Moneda,
): string | undefined {
  if (filas.some((f) => f.efecto === undefined)) return undefined;
  const total = filas.reduce((suma, f) => suma.plus(f.efecto!), new Decimal(0));
  const redondo = total.toDecimalPlaces(0);
  if (redondo.isZero()) return undefined;
  const texto = formatearDinero(
    { monto: redondo.abs(), moneda },
    { decimales: 0 },
  );
  return `${redondo.isNegative() ? "−" : "+"}${texto}`;
}

export function ListaMovimientos({
  filas,
  moneda,
  navegacionMes,
  vacio,
}: {
  filas: FilaMovimiento[];
  /** En qué moneda van los totales del día. */
  moneda: Moneda;
  /** Las flechas del mes; vienen del servidor porque cambian la URL. */
  navegacionMes: ReactNode;
  /** Qué decir si el mes no tiene movimientos. */
  vacio: string;
}) {
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [busqueda, setBusqueda] = useState("");
  const [abierta, setAbierta] = useState<FilaMovimiento>();

  const buscado = sinTildes(busqueda.trim());
  const visibles = filas.filter(
    (f) =>
      (filtro === "todos" || f.tipo === filtro) &&
      (!buscado || f.busqueda.includes(buscado)),
  );
  const dias = agruparPorDia(visibles);
  const limpiar = () => {
    setBusqueda("");
    setFiltro("todos");
  };

  return (
    <>
      <label className="mb-3 flex h-11 items-center gap-2 rounded-xl border border-borde bg-superficie px-3 focus-within:border-borde-fuerte">
        <Search aria-hidden className="size-4 text-texto-terciario" />
        <span className="sr-only">Buscar</span>
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por concepto, categoría o cuenta"
          className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-texto-terciario"
        />
      </label>

      <div
        role="group"
        aria-label="Filtrar por tipo"
        className="-mx-5 mb-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-5"
      >
        {FILTROS.map(({ valor, texto }) => (
          <button
            key={valor}
            type="button"
            aria-pressed={filtro === valor}
            onClick={() => setFiltro(valor)}
            className={cn(
              "h-9 shrink-0 rounded-full border px-4 text-sm font-semibold transition-colors active:scale-95",
              filtro === valor
                ? "border-texto bg-texto text-fondo"
                : "border-borde bg-superficie text-texto-secundario",
            )}
          >
            {texto}
          </button>
        ))}
      </div>

      {navegacionMes}

      {filas.length === 0 ? (
        <p className="rounded-card border border-borde bg-superficie p-5 text-texto-secundario">
          {vacio}
        </p>
      ) : dias.length === 0 ? (
        <div className="rounded-card border border-borde bg-superficie p-5 text-center">
          <p className="text-texto-secundario">
            {buscado
              ? `No encontramos movimientos con “${busqueda.trim()}”.`
              : "No hay movimientos de este tipo en el mes."}
          </p>
          <Button variant="ghost" className="mt-2 text-marca" onClick={limpiar}>
            Ver todos
          </Button>
        </div>
      ) : (
        <>
          {dias.map((dia) => {
            const total = totalDelDia(dia.filas, moneda);
            return (
              <section
                key={dia.fecha}
                aria-labelledby={`dia-${dia.fecha}`}
                className="mb-5"
              >
                <div className="mb-2 flex items-baseline justify-between px-1">
                  <h2
                    id={`dia-${dia.fecha}`}
                    className="text-sm font-semibold text-texto-secundario"
                  >
                    {dia.nombre}
                  </h2>
                  {total && (
                    <span className="tipo-caption text-texto-terciario tabular-nums">
                      {total}
                    </span>
                  )}
                </div>
                <ul className="divide-y divide-borde overflow-hidden rounded-card border border-borde bg-superficie">
                  {dia.filas.map((fila) => (
                    <li key={fila.id}>
                      <Fila fila={fila} alTocar={() => setAbierta(fila)} />
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
          <p className="text-center tipo-caption text-texto-terciario">
            Tocá un movimiento para ver el detalle o borrarlo
          </p>
        </>
      )}

      <DetalleMovimiento
        fila={abierta}
        alCerrar={() => setAbierta(undefined)}
      />
    </>
  );
}

/** Una fila de movimiento; también la usa el Inicio. */
export function Fila({
  fila,
  alTocar,
}: {
  fila: FilaMovimiento;
  alTocar: () => void;
}) {
  return (
    <button
      type="button"
      onClick={alTocar}
      className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-superficie-elevada active:bg-superficie-elevada"
    >
      <IconoMovimiento
        categoria={fila.categoria}
        transferencia={fila.tipo === "transferencia"}
      />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{fila.titulo}</span>
        <span className="block truncate text-sm text-texto-terciario">
          {fila.detalle}
        </span>
      </span>
      <span className="text-right">
        <span
          className={cn(
            "block font-semibold whitespace-nowrap tabular-nums",
            fila.tipo === "ingreso" && "text-marca",
            fila.tipo === "transferencia" && "text-texto-secundario",
          )}
        >
          {fila.monto}
        </span>
        {fila.equivalente && (
          <span className="block tipo-caption whitespace-nowrap text-texto-terciario tabular-nums">
            {fila.equivalente}
          </span>
        )}
      </span>
    </button>
  );
}
