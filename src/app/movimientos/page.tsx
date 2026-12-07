import type { Metadata } from "next";
import { EstadoVacio } from "@/components/estado-vacio";
import { Pantalla } from "@/components/pantalla";

export const metadata: Metadata = { title: "Movimientos" };

export default function MovimientosPage() {
  return (
    <Pantalla titulo="Movimientos">
      <EstadoVacio>
        Acá vas a ver tus gastos e ingresos en pesos y dólares.
      </EstadoVacio>
    </Pantalla>
  );
}
