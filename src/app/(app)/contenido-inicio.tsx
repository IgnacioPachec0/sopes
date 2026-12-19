import type Decimal from "decimal.js";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BarraComposicion } from "@/components/inicio/barra-composicion";
import { GraficoPatrimonio } from "@/components/inicio/grafico-patrimonio";
import {
  type FilaPresupuesto,
  Presupuestos,
} from "@/components/inicio/presupuestos";
import { UltimosMovimientos } from "@/components/inicio/ultimos-movimientos";
import { BlurFade } from "@/components/magic-ui/blur-fade";
import { MontoAnimado } from "@/components/monto-animado";
import { aFilas } from "@/components/movimientos/filas";
import { MovimientoSuave } from "@/components/movimiento-suave";
import {
  type Dinero,
  dinero,
  formatearDinero,
  type Moneda,
} from "@/domain/dinero";
import { resumenDelMes } from "@/domain/evolucion";
import { fechaEnArgentina, nombreDelMes } from "@/domain/fecha";
import { aOtraMoneda } from "@/domain/patrimonio";
import { escribirMonto } from "@/domain/dinero";
import { crearContainer } from "@/infrastructure/container";
import { leerMoneda } from "./preferencias";

const mesCorto = new Intl.DateTimeFormat("es-AR", {
  month: "short",
  timeZone: "UTC",
});

const etiquetaMes = (mes: string) => {
  const texto = mesCorto
    .format(new Date(`${mes}-15T12:00:00Z`))
    .replace(".", "");
  return texto.charAt(0).toUpperCase() + texto.slice(1, 3);
};

const redondo = (d: Dinero) => formatearDinero(d, { decimales: 0 });

/** Las secciones entran una tras otra, apenas escalonadas. */
const ESCALON = 0.08;

export async function ContenidoInicio() {
  const { prepararInicio } = await crearContainer();
  const hoy = fechaEnArgentina(new Date());
  const [datos, moneda] = await Promise.all([
    prepararInicio(hoy),
    leerMoneda(),
  ]);

  // Sin cuentas todavía: la bienvenida de 3 pasos.
  if (datos.cuentas.length === 0) redirect("/bienvenida");

  const { patrimonio, mep } = datos;
  const enMoneda = (usd: Dinero): Dinero =>
    moneda === "USD" || !mep ? usd : aOtraMoneda(usd, mep);
  const otra = (usd: Dinero): Dinero =>
    moneda === "USD" && mep ? aOtraMoneda(usd, mep) : usd;

  const resumen = resumenDelMes(datos.movimientosDelMes, moneda, mep);
  const ultimas = aFilas(
    {
      movimientos: datos.movimientosDelMes.slice(0, 3),
      cuentas: datos.cuentas,
      categorias: datos.categorias,
      mep,
    },
    hoy,
    moneda,
  );
  const esteMes = hoy.slice(0, 7);

  // Los topes viven en USD; en pesos se muestran al MEP de hoy.
  const enLaMoneda = (usd: Decimal) =>
    moneda === "ARS" && mep ? usd.times(mep) : usd;
  const monedaTopes: Moneda = moneda === "ARS" && mep ? "ARS" : "USD";
  const nombreDe = new Map(datos.categorias.map((c) => [c.id, c.nombre]));
  const filasPresupuesto: FilaPresupuesto[] = datos.presupuestos.map((p) => ({
    categoriaId: p.categoriaId,
    nombre: nombreDe.get(p.categoriaId) ?? "Categoría",
    gastado: redondo(dinero(enLaMoneda(p.gastado), monedaTopes)),
    tope: escribirMonto(enLaMoneda(p.tope).toDecimalPlaces(0)),
    proporcion: p.proporcion.toNumber(),
    estado: p.estado,
    exceso:
      p.estado === "excedido"
        ? redondo(dinero(enLaMoneda(p.gastado.minus(p.tope)), monedaTopes))
        : undefined,
  }));
  const topeDe = new Map(
    datos.presupuestos.map((p) => [p.categoriaId, p.tope]),
  );
  const mesPasado = (id: string) =>
    datos.gastadoMesPasado.get(id)?.toDecimalPlaces(0).toNumber();
  // Primero las que tienen tope, después donde más se gastó.
  const categoriasEditables = datos.categorias
    .map((c) => ({
      id: c.id,
      nombre: c.nombre,
      tope: topeDe.has(c.id) ? escribirMonto(topeDe.get(c.id)!) : "",
      mesPasado: mesPasado(c.id),
    }))
    .sort(
      (a, b) =>
        Number(Boolean(b.tope)) - Number(Boolean(a.tope)) ||
        (b.mesPasado ?? 0) - (a.mesPasado ?? 0),
    );
  const masGastada = categoriasEditables.find((c) => (c.mesPasado ?? 0) > 0);

  return (
    <MovimientoSuave>
      <BlurFade>
        {patrimonio ? (
          <TarjetaPatrimonio
            moneda={moneda}
            total={enMoneda(patrimonio.total)}
            totalOtra={otra(patrimonio.total)}
            liquido={enMoneda(patrimonio.liquido)}
            invertido={enMoneda(patrimonio.invertido)}
            evolucion={patrimonio.evolucion.map((p) => ({
              mes: etiquetaMes(p.mes),
              valor: p.total.monto.toNumber(),
            }))}
          />
        ) : (
          <section className="rounded-card border border-borde bg-superficie p-5">
            <p className="tipo-caption font-semibold tracking-wide text-texto-terciario uppercase">
              Patrimonio neto
            </p>
            <p className="mt-2 tipo-body-sm text-texto-secundario">
              Todavía no tenemos la cotización del dólar MEP para sumar tus
              pesos y tus dólares. Vuelve a aparecer apenas llegue.
            </p>
          </section>
        )}
      </BlurFade>

      <BlurFade delay={ESCALON}>
        <section
          aria-labelledby="resumen-mes"
          className="mt-4 rounded-card border border-borde bg-superficie p-5"
        >
          <div className="flex items-baseline justify-between">
            <h2
              id="resumen-mes"
              className="font-heading text-lg font-extrabold"
            >
              {nombreDelMes(esteMes).split(" ")[0]}
            </h2>
            <span className="tipo-caption text-texto-terciario">
              Al {Number(hoy.slice(8))} {etiquetaMes(esteMes).toLowerCase()}
            </span>
          </div>
          <dl className="mt-3 grid grid-cols-3 gap-3">
            <Dato
              nombre="Ingresos"
              valor={redondo(dinero(resumen.ingresos, moneda))}
            />
            <Dato
              nombre="Gastos"
              valor={redondo(dinero(resumen.gastos, moneda))}
            />
            <Dato
              nombre="Ahorro"
              valor={
                resumen.ahorro === undefined
                  ? "—"
                  : `${resumen.ahorro.times(100).toDecimalPlaces(0).toString()}%`
              }
              color={
                resumen.ahorro === undefined
                  ? undefined
                  : resumen.ahorro.isNegative()
                    ? "text-[#f87171]"
                    : "text-marca"
              }
            />
          </dl>
        </section>
      </BlurFade>

      <BlurFade delay={ESCALON * 2}>
        <Presupuestos
          filas={filasPresupuesto}
          categorias={categoriasEditables}
          sugerencia={
            masGastada
              ? {
                  nombre: masGastada.nombre,
                  gastado: redondo(dinero(masGastada.mesPasado!, "USD")),
                }
              : undefined
          }
        />
      </BlurFade>

      <BlurFade delay={ESCALON * 3}>
        <section aria-labelledby="ultimos" className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="ultimos" className="font-heading text-lg font-extrabold">
              Últimos movimientos
            </h2>
            {ultimas.length > 0 && (
              <Link
                href="/movimientos"
                className="-mr-2 flex h-9 items-center gap-0.5 rounded-xl px-2 text-sm font-semibold text-marca hover:bg-superficie"
              >
                Ver todos
                <ChevronRight aria-hidden className="size-[15px]" />
              </Link>
            )}
          </div>
          {ultimas.length > 0 ? (
            <UltimosMovimientos filas={ultimas} />
          ) : (
            <p className="rounded-card border border-borde bg-superficie p-5 text-texto-secundario">
              Todavía no cargaste movimientos este mes. Tocá + para sumar el
              primero.
            </p>
          )}
        </section>
      </BlurFade>
    </MovimientoSuave>
  );
}

function Dato({
  nombre,
  valor,
  color,
}: {
  nombre: string;
  valor: string;
  color?: string;
}) {
  return (
    <div className="min-w-0">
      <dt className="tipo-caption text-texto-terciario">{nombre}</dt>
      <dd className={`truncate font-semibold tabular-nums ${color ?? ""}`}>
        {valor}
      </dd>
    </div>
  );
}

export function TarjetaPatrimonio({
  moneda,
  total,
  totalOtra,
  liquido,
  invertido,
  evolucion,
}: {
  moneda: Moneda;
  total: Dinero;
  totalOtra: Dinero;
  liquido: Dinero;
  invertido: Dinero;
  evolucion: { mes: string; valor: number }[];
}) {
  const [anterior, actual] = evolucion.slice(-2).map((p) => p.valor);
  const variacion =
    anterior && actual !== undefined && anterior > 0
      ? ((actual - anterior) / anterior) * 100
      : undefined;
  const sumaPartes = liquido.monto.plus(invertido.monto);
  const porcentaje = (d: Dinero) =>
    sumaPartes.greaterThan(0)
      ? d.monto.div(sumaPartes).times(100).toNumber()
      : 0;

  return (
    <div className="relative">
      {/* El halo verde del prototipo, detrás de la tarjeta. */}
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-x-8 -inset-y-10 bg-[radial-gradient(50%_50%_at_50%_45%,rgba(16,185,129,0.08),transparent)]"
      />
      <section
        aria-labelledby="patrimonio"
        className="relative rounded-card border border-borde bg-superficie p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <p
            id="patrimonio"
            className="tipo-caption font-semibold tracking-wide text-texto-terciario uppercase"
          >
            Patrimonio neto
          </p>
          {variacion !== undefined && Math.abs(variacion) >= 0.05 && (
            <span
              className={
                variacion > 0
                  ? "rounded-full border border-marca/25 bg-marca/12 px-2.5 py-1 text-xs font-semibold text-marca"
                  : "rounded-full border border-[#f87171]/25 bg-[#f87171]/12 px-2.5 py-1 text-xs font-semibold text-[#f87171]"
              }
            >
              {variacion > 0 ? "▲" : "▼"}{" "}
              {Math.abs(variacion).toFixed(1).replace(".", ",")}% este mes
            </span>
          )}
        </div>
        <p className="mt-3 tipo-saldo">
          <MontoAnimado monto={total.monto.toString()} moneda={moneda} />
        </p>
        <p className="mt-1 tipo-body-sm text-texto-terciario">
          ≈ {redondo(totalOtra)}
        </p>
        {evolucion.length > 1 && (
          <GraficoPatrimonio
            valores={evolucion.map((p) => p.valor)}
            meses={evolucion.map((p) => p.mes)}
            descripcion={`Patrimonio de ${evolucion[0]!.mes} a ${evolucion.at(-1)!.mes}, al dólar MEP de hoy`}
          />
        )}
        <BarraComposicion
          liquido={{ porcentaje: porcentaje(liquido), monto: redondo(liquido) }}
          invertido={{
            porcentaje: porcentaje(invertido),
            monto: redondo(invertido),
          }}
        />
      </section>
    </div>
  );
}
