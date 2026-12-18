import { CircleAlert, CircleCheck } from "lucide-react";
import { DesconectarBroker } from "@/components/inversiones/desconectar-broker";

/** La conexión ya hecha: su estado y cómo desconectarla. */
export function BrokerConectado({
  brokerId,
  nombre,
  rechazada,
  desde,
}: {
  brokerId: string;
  nombre: string;
  /** El broker dejó de aceptar las claves. */
  rechazada: boolean;
  /** "18 dic", ya formateado. */
  desde: string;
}) {
  const Icono = rechazada ? CircleAlert : CircleCheck;

  return (
    <section
      aria-label={`Conexión con ${nombre}`}
      className="rounded-card border border-borde bg-superficie p-5"
    >
      <p className="tipo-caption font-semibold tracking-wide text-texto-terciario uppercase">
        Cartera {nombre}
      </p>
      <p
        className={`mt-3 flex items-center gap-2 font-semibold ${rechazada ? "text-advertencia" : "text-marca"}`}
      >
        <Icono aria-hidden className="size-5" />
        {rechazada
          ? `${nombre} ya no acepta tus claves`
          : `Conectada desde el ${desde}`}
      </p>
      <p className="mt-1 text-texto-secundario">
        {rechazada
          ? "Desconectala y cargá las claves nuevas."
          : "Tus posiciones van a aparecer acá cuando termine la primera sincronización."}
      </p>
      <div className="mt-3">
        <DesconectarBroker brokerId={brokerId} nombre={nombre} />
      </div>
    </section>
  );
}
