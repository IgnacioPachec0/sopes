import { EstadoVacio } from "@/components/estado-vacio";
import { formatearCorto, haceCuanto } from "@/components/formato";
import { BrokerConectado } from "@/components/inversiones/broker-conectado";
import { ConectarBroker } from "@/components/inversiones/conectar-broker";
import { DesconectarBroker } from "@/components/inversiones/desconectar-broker";
import { Distribucion } from "@/components/inversiones/distribucion";
import { ListaPosiciones } from "@/components/inversiones/lista-posiciones";
import { TotalCartera } from "@/components/inversiones/total-cartera";
import { type Dinero, escribirMonto, type Moneda } from "@/domain/dinero";
import { aOtraMoneda, patrimonioEnUsd } from "@/domain/patrimonio";
import { crearContainer } from "@/infrastructure/container";
import { leerMoneda } from "../preferencias";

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

  const [{ mep, brokers }, moneda] = await Promise.all([
    container.prepararInversiones(),
    leerMoneda(),
  ]);
  const datos = brokers.find((b) => b.conexion.broker === ppi.id);

  if (!datos) {
    return (
      <ConectarBroker
        brokerId={ppi.id}
        nombre={ppi.nombre}
        campos={ppi.campos.map(({ clave, etiqueta }) => ({ clave, etiqueta }))}
        dondeEstan="Las encontrás en la web de PPI, en Gestiones → Gestión de servicio API."
      />
    );
  }

  const { conexion, cartera, total, distribucion } = datos;
  const rechazada = conexion.estado === "rechazada";
  if (!cartera?.actualizadaEn || rechazada) {
    return (
      <BrokerConectado
        brokerId={ppi.id}
        nombre={ppi.nombre}
        rechazada={rechazada}
        desde={DIA.format(new Date(conexion.conectadaEn)).replace(".", "")}
      />
    );
  }

  const ahora = new Date().getTime();
  // En la moneda que eligió arriba; sin MEP, cada una en la suya.
  const enMoneda = (d: Dinero, m: Moneda) =>
    mep && d.moneda !== m ? aOtraMoneda(d, mep) : d;
  const totalUsd = total?.monto;
  const vieja =
    cartera.ultimoIntento !== undefined &&
    cartera.ultimoIntento.resultado !== "ok";

  return (
    <div className="flex flex-col gap-4">
      {vieja && (
        <p
          role="status"
          className="rounded-card border border-advertencia/40 bg-advertencia/10 p-4 text-advertencia"
        >
          No pudimos actualizar {ppi.nombre}. Tus datos son de{" "}
          {haceCuanto(cartera.actualizadaEn, ahora)}; probamos de nuevo en unos
          minutos.
        </p>
      )}
      <TotalCartera
        nombre={ppi.nombre}
        principal={total && enMoneda(total, moneda)}
        otra={total && enMoneda(total, moneda === "USD" ? "ARS" : "USD")}
        cantidad={cartera.posiciones.length}
        actualizada={haceCuanto(cartera.actualizadaEn, ahora)}
        vieja={vieja}
      />
      {distribucion && distribucion.length > 0 && (
        <Distribucion
          clases={distribucion.map(({ clase, proporcion }) => ({
            clase,
            proporcion,
          }))}
        />
      )}
      {cartera.posiciones.length > 0 && (
        <ListaPosiciones
          filas={cartera.posiciones.map((p) => ({
            ticker: p.ticker,
            descripcion: p.descripcion,
            cantidad: escribirMonto(p.cantidad.toDecimalPlaces(4)),
            valor: formatearCorto(enMoneda(p.valuacion, moneda), {
              redondo: true,
            }),
            peso:
              mep && totalUsd && !totalUsd.isZero()
                ? patrimonioEnUsd([p.valuacion], mep)
                    .monto.div(totalUsd)
                    .times(100)
                    .toNumber()
                : 0,
          }))}
        />
      )}
      <DesconectarBroker brokerId={ppi.id} nombre={ppi.nombre} />
    </div>
  );
}
