import type { Metadata } from "next";
import { Suspense } from "react";
import { BarraMoneda } from "@/app/(app)/barra-moneda";
import { EsqueletoInicio } from "@/components/inicio/esqueleto-inicio";
import { Pantalla } from "@/components/pantalla";
import { ContenidoInicio } from "./contenido-inicio";

export const metadata: Metadata = { title: "Inicio" };

export default function InicioPage() {
  return (
    <Pantalla titulo="Inicio" accesorio={<BarraMoneda />}>
      <Suspense fallback={<EsqueletoInicio />}>
        <ContenidoInicio />
      </Suspense>
    </Pantalla>
  );
}
