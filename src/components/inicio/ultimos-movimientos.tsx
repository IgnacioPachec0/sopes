"use client";

import { useState } from "react";
import { DetalleMovimiento } from "@/components/movimientos/detalle-movimiento";
import type { FilaMovimiento } from "@/components/movimientos/filas";
import { Fila } from "@/components/movimientos/lista-movimientos";

/** Las últimas filas, con el mismo detalle que en Movimientos. */
export function UltimosMovimientos({ filas }: { filas: FilaMovimiento[] }) {
  const [abierta, setAbierta] = useState<FilaMovimiento>();
  return (
    <>
      <ul className="divide-y divide-borde overflow-hidden rounded-card border border-borde bg-superficie">
        {filas.map((fila) => (
          <li key={fila.id}>
            <Fila fila={fila} alTocar={() => setAbierta(fila)} />
          </li>
        ))}
      </ul>
      <DetalleMovimiento
        fila={abierta}
        alCerrar={() => setAbierta(undefined)}
      />
    </>
  );
}
