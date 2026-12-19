import { CircleCheck, PieChart, TrendingUp, Wallet } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { CompaneroFlotando } from "@/components/bienvenida/companero";
import { PrimerasCuentas } from "@/components/bienvenida/primeras-cuentas";
import { Progreso } from "@/components/bienvenida/progreso";
import { ConectarBroker } from "@/components/inversiones/conectar-broker";
import { Button } from "@/components/ui/button";
import { crearContainer } from "@/infrastructure/container";

const PUNTOS = [
  {
    Icono: Wallet,
    texto: "Anotás tus gastos en pesos o en dólares, en segundos.",
  },
  { Icono: TrendingUp, texto: "Tu cartera de PPI se actualiza sola." },
  {
    Icono: PieChart,
    texto: "Ves todo en un solo número: tu patrimonio en USD MEP.",
  },
];

function Encabezado({
  paso,
  total,
  titulo,
  bajada,
}: {
  paso: number;
  total: number;
  titulo: string;
  bajada: ReactNode;
}) {
  return (
    <>
      <Progreso paso={paso} total={total} />
      <h1 className="mt-6 font-heading text-2xl font-extrabold">{titulo}</h1>
      <p className="mt-2 mb-6 text-texto-secundario">{bajada}</p>
    </>
  );
}

/** Paso 1: el Compañero se presenta y cuenta qué hace Sopes. */
export function Hola({ total }: { total: number }) {
  return (
    <section className="flex flex-1 flex-col">
      <Progreso paso={1} total={total} />
      <div className="flex flex-1 flex-col justify-center py-8 text-center">
        <CompaneroFlotando />
        <h1 className="mt-6 font-heading text-2xl font-extrabold">
          Hola, soy tu Compañero.
        </h1>
        <p className="mt-2 text-texto-secundario">
          Te ayudo a ver clara tu plata.
        </p>
        <ul className="mt-8 flex flex-col gap-3 text-left">
          {PUNTOS.map(({ Icono, texto }) => (
            <li
              key={texto}
              className="flex items-center gap-3 rounded-card border border-borde bg-superficie p-4"
            >
              <span
                aria-hidden
                className="flex size-[33px] shrink-0 items-center justify-center rounded-full bg-marca/15 text-marca"
              >
                <Icono className="size-4" />
              </span>
              <span>{texto}</span>
            </li>
          ))}
        </ul>
      </div>
      <Button asChild size="lg" className="w-full">
        <Link href="?paso=2">Empezar</Link>
      </Button>
    </section>
  );
}

/** Lee la sesión: va dentro de un Suspense. */
export async function PasoBienvenida({
  pasoPedido,
}: {
  pasoPedido: Promise<string | string[] | undefined>;
}) {
  const container = await crearContainer();
  const ppi = container.brokers.obtener("ppi");
  // Sin broker disponible, la bienvenida es de 2 pasos.
  const total = ppi ? 3 : 2;
  const pedido = Number(await pasoPedido);
  const paso =
    Number.isInteger(pedido) && pedido >= 1 && pedido <= total ? pedido : 1;

  if (paso === 1) return <Hola total={total} />;

  if (paso === 2) {
    return (
      <section>
        <Encabezado
          paso={2}
          total={total}
          titulo="¿Dónde tenés tu plata?"
          bajada="Elegí tus cuentas. Con esto ya podés cargar gastos."
        />
        <PrimerasCuentas />
      </section>
    );
  }

  if (!ppi) redirect("/");
  const conectado = (await container.conexionesBroker()).some(
    (c) => c.broker === ppi.id,
  );

  return (
    <section className="flex flex-1 flex-col">
      <Encabezado
        paso={3}
        total={total}
        titulo={`¿Invertís con ${ppi.nombre}?`}
        bajada="Es opcional. Lo podés conectar cuando quieras desde Inversiones."
      />
      {conectado ? (
        <p className="flex items-center gap-3 rounded-card border border-marca bg-superficie p-5">
          <CircleCheck aria-hidden className="size-6 shrink-0 text-marca" />
          {ppi.nombre} quedó conectado. Tu cartera aparece en unos minutos.
        </p>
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
      <div className="flex-1" />
      <Button
        asChild
        size="lg"
        variant={conectado ? "default" : "ghost"}
        className="mt-6 w-full"
      >
        <Link href="/">{conectado ? "Ir al Inicio" : "Ahora no"}</Link>
      </Button>
    </section>
  );
}
