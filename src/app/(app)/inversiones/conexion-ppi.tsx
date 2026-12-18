import { EstadoVacio } from "@/components/estado-vacio";
import { BrokerConectado } from "@/components/inversiones/broker-conectado";
import { ConectarBroker } from "@/components/inversiones/conectar-broker";
import { crearContainer } from "@/infrastructure/container";

const DIA = new Intl.DateTimeFormat("es-AR", {
  day: "numeric",
  month: "short",
  timeZone: "America/Argentina/Buenos_Aires",
});

/** Lee la sesión: va dentro de un Suspense. */
export async function ConexionPpi() {
  const container = await crearContainer();
  const ppi = container.brokers.obtener("ppi");
  if (!ppi) {
    return (
      <EstadoVacio>Conectar PPI todavía no está disponible acá.</EstadoVacio>
    );
  }

  const conexion = (await container.conexionesBroker()).find(
    (c) => c.broker === ppi.id,
  );
  if (conexion) {
    return (
      <BrokerConectado
        brokerId={ppi.id}
        nombre={ppi.nombre}
        rechazada={conexion.estado === "rechazada"}
        desde={DIA.format(new Date(conexion.conectadaEn)).replace(".", "")}
      />
    );
  }
  return (
    <ConectarBroker
      brokerId={ppi.id}
      nombre={ppi.nombre}
      campos={ppi.campos.map(({ clave, etiqueta }) => ({ clave, etiqueta }))}
      dondeEstan="Las encontrás en la web de PPI, en Gestiones → Gestión de servicio API."
    />
  );
}
