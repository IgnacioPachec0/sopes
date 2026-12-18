import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { aFilas } from "@/components/movimientos/filas";
import { ListaMovimientos } from "@/components/movimientos/lista-movimientos";
import {
  esMesValido,
  fechaEnArgentina,
  moverMes,
  nombreDelMes,
} from "@/domain/fecha";
import { crearContainer } from "@/infrastructure/container";
import { leerMoneda } from "../preferencias";

const FLECHA =
  "flex size-11 items-center justify-center rounded-full text-texto-secundario transition-colors hover:bg-superficie-elevada";

/** Lee los movimientos del mes de la URL (?mes=YYYY-MM) en cada pedido. */
export async function MovimientosDelMes({
  mesPedido,
}: {
  mesPedido: Promise<string | string[] | undefined>;
}) {
  const { listarMovimientos } = await crearContainer();
  const hoy = fechaEnArgentina(new Date());
  const esteMes = hoy.slice(0, 7);
  const pedido = await mesPedido;
  // Un mes inválido o futuro vuelve al actual en vez de romper la pantalla.
  const mes =
    typeof pedido === "string" && esMesValido(pedido) && pedido <= esteMes
      ? pedido
      : esteMes;
  const [datos, moneda] = await Promise.all([
    listarMovimientos(mes),
    leerMoneda(),
  ]);
  const nombre = nombreDelMes(mes);
  const siguiente = moverMes(mes, 1);

  return (
    <ListaMovimientos
      key={mes}
      filas={aFilas(datos, hoy, moneda)}
      moneda={moneda}
      vacio={
        mes === esteMes
          ? "Todavía no cargaste movimientos este mes. Tocá + para sumar el primero."
          : `No hay movimientos en ${nombre.toLowerCase()}.`
      }
      navegacionMes={
        <nav
          aria-label="Mes"
          className="mb-4 flex items-center justify-between"
        >
          <Link
            href={`?mes=${moverMes(mes, -1)}`}
            aria-label="Mes anterior"
            className={FLECHA}
          >
            <ChevronLeft aria-hidden className="size-[18px]" />
          </Link>
          <p className="font-extrabold" aria-live="polite">
            {nombre}
          </p>
          {siguiente <= esteMes ? (
            <Link
              href={`?mes=${siguiente}`}
              aria-label="Mes siguiente"
              className={FLECHA}
            >
              <ChevronRight aria-hidden className="size-[18px]" />
            </Link>
          ) : (
            <span aria-hidden className={`${FLECHA} opacity-30`}>
              <ChevronRight className="size-[18px]" />
            </span>
          )}
        </nav>
      }
    />
  );
}
