import type { Metadata } from "next";
import { EstadoVacio } from "@/components/estado-vacio";
import { Pantalla } from "@/components/pantalla";

export const metadata: Metadata = { title: "Inicio" };

export default function InicioPage() {
  return (
    <Pantalla titulo="Inicio">
      <EstadoVacio>Acá vas a ver tu patrimonio en USD MEP.</EstadoVacio>
    </Pantalla>
  );
}
