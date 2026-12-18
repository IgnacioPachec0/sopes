import { BarraMoneda } from "@/app/(app)/barra-moneda";
import { EstadoVacio } from "@/components/estado-vacio";
import { Pantalla } from "@/components/pantalla";

export default function InicioPage() {
  return (
    <Pantalla titulo="Inicio" accesorio={<BarraMoneda />}>
      <EstadoVacio>Acá vas a ver tu patrimonio en USD MEP.</EstadoVacio>
    </Pantalla>
  );
}
