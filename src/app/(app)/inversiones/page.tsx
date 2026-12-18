import type { Metadata } from "next";
import { Suspense } from "react";
import { BarraMoneda } from "@/app/(app)/barra-moneda";
import { Pantalla } from "@/components/pantalla";
import { ConexionPpi } from "./conexion-ppi";

export const metadata: Metadata = { title: "Inversiones" };

export default function InversionesPage() {
  return (
    <Pantalla titulo="Inversiones" accesorio={<BarraMoneda />}>
      <Suspense
        fallback={
          <div
            aria-hidden
            className="h-52 animate-pulse rounded-card border border-borde bg-superficie"
          />
        }
      >
        <ConexionPpi />
      </Suspense>
    </Pantalla>
  );
}
