import type { Metadata } from "next";
import { EstadoVacio } from "@/components/estado-vacio";
import { Pantalla } from "@/components/pantalla";
import { Button } from "@/components/ui/button";
import { salir } from "@/app/login/acciones";

export const metadata: Metadata = { title: "Cuentas" };

export default function CuentasPage() {
  return (
    <Pantalla titulo="Cuentas">
      <EstadoVacio>Acá vas a ver tus cuentas y sus saldos.</EstadoVacio>
      <form action={salir} className="mt-6">
        <Button type="submit" variant="secondary" className="w-full">
          Cerrar sesión
        </Button>
      </form>
    </Pantalla>
  );
}
