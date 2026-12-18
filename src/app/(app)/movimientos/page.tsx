import type { Metadata } from "next";
import { BarraMoneda } from "@/app/(app)/barra-moneda";
import { Suspense } from "react";
import { EsqueletoMovimientos } from "@/components/movimientos/esqueleto-movimientos";
import { Pantalla } from "@/components/pantalla";
import { MovimientosDelMes } from "./movimientos-del-mes";

export const metadata: Metadata = { title: "Movimientos" };

export default function MovimientosPage({
  searchParams,
}: PageProps<"/movimientos">) {
  return (
    <Pantalla titulo="Movimientos" accesorio={<BarraMoneda />}>
      <Suspense fallback={<EsqueletoMovimientos />}>
        <MovimientosDelMes mesPedido={searchParams.then((p) => p.mes)} />
      </Suspense>
    </Pantalla>
  );
}
