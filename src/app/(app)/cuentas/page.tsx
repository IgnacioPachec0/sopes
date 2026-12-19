import type { Metadata } from "next";
import { BarraMoneda } from "@/app/(app)/barra-moneda";
import { Suspense } from "react";
import { salir } from "@/app/login/acciones";
import { EsqueletoCuentas } from "@/components/cuentas/esqueleto-cuentas";
import { TusDatos } from "@/components/cuentas/tus-datos";
import { Pantalla } from "@/components/pantalla";
import { Button } from "@/components/ui/button";
import { ListaCuentas } from "./lista-cuentas";

export const metadata: Metadata = { title: "Cuentas" };

export default function CuentasPage() {
  return (
    <Pantalla titulo="Cuentas" accesorio={<BarraMoneda />}>
      <Suspense fallback={<EsqueletoCuentas />}>
        <ListaCuentas />
      </Suspense>
      <TusDatos />
      <form action={salir} className="mt-4">
        <Button
          type="submit"
          variant="ghost"
          className="w-full text-texto-terciario"
        >
          Cerrar sesión
        </Button>
      </form>
    </Pantalla>
  );
}
