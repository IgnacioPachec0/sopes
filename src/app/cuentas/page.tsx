import type { Metadata } from "next";
import { EstadoVacio } from "@/components/estado-vacio";
import { Pantalla } from "@/components/pantalla";

export const metadata: Metadata = { title: "Cuentas" };

export default function CuentasPage() {
  return (
    <Pantalla titulo="Cuentas">
      <EstadoVacio>Acá vas a ver tus cuentas y sus saldos.</EstadoVacio>
    </Pantalla>
  );
}
