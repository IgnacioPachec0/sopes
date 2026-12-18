import type { Metadata } from "next";
import { BarraMoneda } from "@/app/(app)/barra-moneda";
import { EstadoVacio } from "@/components/estado-vacio";
import { BrokerConectado } from "@/components/inversiones/broker-conectado";
import { ConectarBroker } from "@/components/inversiones/conectar-broker";
import { Pantalla } from "@/components/pantalla";
import { crearContainer } from "@/infrastructure/container";

export const metadata: Metadata = { title: "Inversiones" };

const DIA = new Intl.DateTimeFormat("es-AR", {
  day: "numeric",
  month: "short",
  timeZone: "America/Argentina/Buenos_Aires",
});

export default async function InversionesPage() {
  const container = await crearContainer();
  const ppi = container.brokers.obtener("ppi");
  const conexion = ppi
    ? (await container.conexionesBroker()).find((c) => c.broker === ppi.id)
    : undefined;

  return (
    <Pantalla titulo="Inversiones" accesorio={<BarraMoneda />}>
      {!ppi ? (
        <EstadoVacio>Conectar PPI todavía no está disponible acá.</EstadoVacio>
      ) : conexion ? (
        <BrokerConectado
          brokerId={ppi.id}
          nombre={ppi.nombre}
          rechazada={conexion.estado === "rechazada"}
          desde={DIA.format(new Date(conexion.conectadaEn)).replace(".", "")}
        />
      ) : (
        <ConectarBroker
          brokerId={ppi.id}
          nombre={ppi.nombre}
          campos={ppi.campos.map(({ clave, etiqueta }) => ({
            clave,
            etiqueta,
          }))}
          dondeEstan="Las encontrás en la web de PPI, en Gestiones → Gestión de servicio API."
        />
      )}
    </Pantalla>
  );
}
