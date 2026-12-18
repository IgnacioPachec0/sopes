import type { Metadata } from "next";
import { Suspense } from "react";
import { salir } from "@/app/login/acciones";
import { AgregarCuenta } from "@/components/cuentas/agregar-cuenta";
import { EsqueletoCuentas } from "@/components/cuentas/esqueleto-cuentas";
import { Pantalla } from "@/components/pantalla";
import { Button } from "@/components/ui/button";
import { ListaCuentas } from "./lista-cuentas";

export const metadata: Metadata = { title: "Cuentas" };

export default function CuentasPage() {
  return (
    <Pantalla titulo="Cuentas">
      <div className="mb-2 flex items-center justify-end">
        <AgregarCuenta />
      </div>
      <Suspense fallback={<EsqueletoCuentas />}>
        <ListaCuentas />
      </Suspense>
      <form action={salir} className="mt-6">
        <Button type="submit" variant="secondary" className="w-full">
          Cerrar sesión
        </Button>
      </form>
    </Pantalla>
  );
}
