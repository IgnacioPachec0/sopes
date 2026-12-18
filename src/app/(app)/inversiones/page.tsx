import type { Metadata } from "next";
import { EstadoVacio } from "@/components/estado-vacio";
import { Pantalla } from "@/components/pantalla";

export const metadata: Metadata = { title: "Inversiones" };

export default function InversionesPage() {
  return (
    <Pantalla titulo="Inversiones">
      <EstadoVacio>Acá vas a ver tus posiciones en PPI.</EstadoVacio>
    </Pantalla>
  );
}
