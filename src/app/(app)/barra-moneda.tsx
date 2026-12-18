import { Suspense } from "react";
import { ChipMep } from "@/components/encabezado/chip-mep";
import { SelectorMoneda } from "@/components/encabezado/selector-moneda";
import { formatearDinero } from "@/domain/dinero";
import { fechaEnArgentina } from "@/domain/fecha";
import { CotizacionNoDisponible } from "@/domain/puertos/cotizaciones";
import { crearContainer } from "@/infrastructure/container";
import { leerMoneda } from "./preferencias";

const UN_DIA = 24 * 60 * 60 * 1000;

const hora = new Intl.DateTimeFormat("es-AR", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Argentina/Buenos_Aires",
});
const diaCorto = new Intl.DateTimeFormat("es-AR", {
  day: "numeric",
  month: "short",
  timeZone: "America/Argentina/Buenos_Aires",
});

/** "hoy 15:30", "ayer 18:00" o "3 dic 18:00", en hora de Argentina. */
function cuando(instante: Date, ahora: Date): string {
  const dia = fechaEnArgentina(instante);
  const hoy = fechaEnArgentina(ahora);
  const ayer = fechaEnArgentina(new Date(ahora.getTime() - UN_DIA));
  const etiqueta =
    dia === hoy ? "hoy" : dia === ayer ? "ayer" : diaCorto.format(instante);
  return `${etiqueta} ${hora.format(instante)}`;
}

async function ChipYSelector() {
  const { ultimaMep } = await crearContainer();
  const [moneda, mep] = await Promise.all([
    leerMoneda(),
    ultimaMep().catch((error: unknown) => {
      if (error instanceof CotizacionNoDisponible) return undefined;
      throw error;
    }),
  ]);
  const ahora = new Date();

  return (
    <div className="flex items-center gap-2">
      <ChipMep
        venta={
          mep &&
          formatearDinero({ monto: mep.venta, moneda: "ARS" }, { decimales: 0 })
        }
        ventaCompleta={
          mep && formatearDinero({ monto: mep.venta, moneda: "ARS" })
        }
        actualizado={mep && cuando(mep.fechaHora, ahora)}
        viejo={mep && ahora.getTime() - mep.fechaHora.getTime() > UN_DIA}
      />
      <SelectorMoneda moneda={moneda} />
    </div>
  );
}

/** El chip MEP y USD | ARS de arriba a la derecha de cada pantalla. */
export function BarraMoneda() {
  return (
    <Suspense
      fallback={
        <div aria-hidden className="flex items-center gap-2">
          <div className="h-[27px] w-[72px] animate-pulse rounded-full bg-superficie" />
          <div className="h-[27px] w-[66px] animate-pulse rounded-xl bg-superficie" />
        </div>
      }
    >
      <ChipYSelector />
    </Suspense>
  );
}
