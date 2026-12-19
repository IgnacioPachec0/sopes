"use client";

import Decimal from "decimal.js";
import { ArrowDown, Delete } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useOffline } from "next/offline";
import {
  type ReactNode,
  useActionState,
  useEffect,
  useState,
  useTransition,
} from "react";
import {
  borrarPlantilla,
  type DatosSheet,
  type EstadoCarga,
  guardarMovimiento,
  type TipoCarga,
} from "@/app/(app)/movimientos/acciones";
import { Atajos } from "@/components/movimientos/atajos";
import { guardarNueva } from "@/components/movimientos/guardar-carga";
import type { Edicion } from "@/components/movimientos/filas";
import { iconoDeCategoria } from "@/components/movimientos/icono-categoria";
import { mostrar, type Tecla, teclear } from "@/components/movimientos/teclado";
import { Button } from "@/components/ui/button";
import { dinero, formatearDinero, type Moneda } from "@/domain/dinero";
import { fechaEnArgentina } from "@/domain/fecha";
import { cn } from "@/lib/utils";

const TECLAS: Tecla[] = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  ",",
  "0",
  "borrar",
];

const TIPOS: { valor: TipoCarga; etiqueta: string }[] = [
  { valor: "gasto", etiqueta: "Gasto" },
  { valor: "ingreso", etiqueta: "Ingreso" },
  { valor: "transferencia", etiqueta: "Transferencia" },
];

const ETIQUETA =
  "tipo-caption font-semibold tracking-wide text-texto-terciario uppercase";
const CHIP =
  "inline-flex h-11 items-center gap-2 rounded-full border border-borde-fuerte px-4 whitespace-nowrap text-texto-secundario transition-colors peer-checked:border-marca peer-checked:bg-marca/15 peer-checked:text-texto peer-focus-visible:ring-3 peer-focus-visible:ring-marca/50 peer-disabled:opacity-40";

// La cuenta que usaste la última vez queda elegida: casi siempre es la misma.
const MEMORIA = "sopes.ultimaCuenta";

const simbolo = (moneda: Moneda) => (moneda === "ARS" ? "$" : "USD");
const aDecimal = (tecleado: string) =>
  new Decimal(tecleado.replace(",", ".") || "0");
const hoy = () => fechaEnArgentina(new Date());
const ayer = () => fechaEnArgentina(new Date(Date.now() - 86_400_000));

/** Pasa un monto a la otra moneda al MEP. */
function convertir(monto: Decimal, de: Moneda, mep: Decimal): Decimal {
  return (de === "ARS" ? monto.div(mep) : monto.times(mep)).toDecimalPlaces(2);
}

function Opcion({
  name,
  value,
  checked,
  onChange,
  disabled,
  children,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <label className={cn("shrink-0", disabled ? "" : "cursor-pointer")}>
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        className="peer sr-only"
      />
      <span className={CHIP}>{children}</span>
    </label>
  );
}

/**
 * El formulario de "Nuevo movimiento". Con `inicial`, arranca con los valores
 * de un movimiento existente y al guardar lo reemplaza.
 */
export function CargaRapida({
  datos,
  alGuardar,
  inicial,
}: {
  datos: DatosSheet;
  /** `atajo`: el nombre, si se cargó de un toque con un atajo. */
  alGuardar: (
    guardado: NonNullable<EstadoCarga["guardado"]>,
    atajo?: string,
  ) => void;
  inicial?: Edicion;
}) {
  const { cuentas, categorias } = datos;
  const mep = datos.mep ? new Decimal(datos.mep) : undefined;

  const [tipo, setTipo] = useState<TipoCarga>(inicial?.tipo ?? "gasto");
  const [tecleado, setTecleado] = useState(inicial?.monto ?? "");
  const [tecleadoDestino, setTecleadoDestino] = useState(
    inicial?.montoDestino ?? "",
  );
  const [editando, setEditando] = useState<"sale" | "llega">("sale");
  const [cuentaId, setCuentaId] = useState(() => {
    if (inicial && cuentas.some((c) => c.id === inicial.cuentaId)) {
      return inicial.cuentaId;
    }
    const ultima =
      typeof window === "undefined" ? null : localStorage.getItem(MEMORIA);
    return cuentas.some((c) => c.id === ultima)
      ? ultima!
      : (cuentas[0]?.id ?? "");
  });
  const [destinoId, setDestinoId] = useState(inicial?.cuentaDestinoId ?? "");
  const [categoriaId, setCategoriaId] = useState(inicial?.categoriaId ?? "");
  const [fecha, setFecha] = useState(inicial?.fecha ?? hoy);
  const [nota, setNota] = useState(inicial?.nota ?? "");
  const [conNota, setConNota] = useState(Boolean(inicial?.nota));
  const [notaPedida, setNotaPedida] = useState(false);
  const [plantillas, setPlantillas] = useState(datos.plantillas);
  const [comoAtajo, setComoAtajo] = useState(false);
  const [nombreAtajo, setNombreAtajo] = useState("");
  const [recordarMonto, setRecordarMonto] = useState(true);
  const [usando, setUsando] = useState<string>();
  const [errorAtajo, setErrorAtajo] = useState<string>();
  const [, empezar] = useTransition();
  // El id de una carga nueva lo arma el navegador: si hay que reintentarla
  // (sin señal), el servidor la reconoce y no la duplica.
  const [idNuevo] = useState(() => crypto.randomUUID());
  const offline = useOffline();
  const sinSenal = () => offline || !navigator.onLine;

  const [{ error }, accion, guardando] = useActionState(
    async (previo: EstadoCarga, form: FormData) => {
      const resultado = inicial
        ? await guardarMovimiento(previo, form)
        : await guardarNueva(form, sinSenal());
      if (resultado.guardado) {
        // Corregir uno viejo no cambia cuál es "tu" cuenta de siempre.
        if (!inicial) localStorage.setItem(MEMORIA, cuentaId);
        alGuardar(resultado.guardado);
      }
      return resultado;
    },
    {},
  );

  const transferencia = tipo === "transferencia";
  const moneda = cuentas.find((c) => c.id === cuentaId)?.moneda ?? "ARS";
  const monedaDestino = cuentas.find((c) => c.id === destinoId)?.moneda;
  const cambiaMoneda =
    transferencia && monedaDestino !== undefined && monedaDestino !== moneda;
  const escribiendoLlega = cambiaMoneda && editando === "llega";

  const monto = aDecimal(tecleado);
  const conMonto = monto.greaterThan(0);
  // Lo que llega: lo escrito o, si no, la estimación al MEP de hoy.
  const estimado =
    cambiaMoneda && mep && conMonto ? convertir(monto, moneda, mep) : undefined;
  const llega = tecleadoDestino ? aDecimal(tecleadoDestino) : estimado;

  // Teclado físico en la compu: números, coma o punto y borrar.
  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      // Solo se ignora si se está escribiendo en un campo (la nota, la
      // fecha): con el foco en un chip (radio o casilla), los números van
      // al monto.
      const escribiendo =
        e.target instanceof HTMLTextAreaElement ||
        (e.target instanceof HTMLInputElement &&
          !["radio", "checkbox"].includes(e.target.type));
      if (escribiendo) return;
      const tecla: Tecla | undefined = /^\d$/.test(e.key)
        ? (e.key as Tecla)
        : e.key === "," || e.key === "."
          ? ","
          : e.key === "Backspace"
            ? "borrar"
            : undefined;
      if (!tecla) return;
      e.preventDefault();
      (escribiendoLlega ? setTecleadoDestino : setTecleado)((t) =>
        teclear(t, tecla),
      );
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, [escribiendoLlega]);

  if (datos.error) {
    return (
      <p role="alert" className="px-4 text-error">
        {datos.error}
      </p>
    );
  }
  if (cuentas.length === 0) {
    return (
      <div className="flex flex-col gap-4 px-4">
        <p className="text-texto-secundario">
          Para cargar un movimiento primero necesitás una cuenta: tu efectivo,
          un banco o una billetera.
        </p>
        <Button asChild size="lg">
          <Link href="/cuentas">Agregar una cuenta</Link>
        </Button>
      </div>
    );
  }

  // Qué falta, en orden: se muestra en lugar de un botón gris mudo.
  const falta = !conMonto
    ? "Escribí el monto"
    : transferencia && !destinoId
      ? "Elegí a qué cuenta va"
      : cambiaMoneda && !llega?.greaterThan(0)
        ? "Escribí cuánto llegó"
        : !transferencia && !categoriaId
          ? "Elegí una categoría"
          : !transferencia && comoAtajo && !nombreAtajo.trim()
            ? "Poné un nombre para el atajo"
            : undefined;
  const nombreTipo = TIPOS.find(
    (t) => t.valor === tipo,
  )!.etiqueta.toLowerCase();

  const simboloDe = (id: string) =>
    simbolo(cuentas.find((c) => c.id === id)?.moneda ?? "ARS");

  // Con monto, el atajo se guarda de un toque (y se puede deshacer); sin
  // monto, completa el formulario y solo falta escribirlo.
  const usarAtajo = (p: DatosSheet["plantillas"][number]) => {
    setErrorAtajo(undefined);
    if (!p.monto) {
      setTipo(p.tipo);
      setCuentaId(p.cuentaId);
      setCategoriaId(p.categoriaId);
      setNota(p.nombre);
      setConNota(true);
      return;
    }
    setUsando(p.id);
    const form = new FormData();
    form.set("tipo", p.tipo);
    form.set("cuenta", p.cuentaId);
    form.set("categoria", p.categoriaId);
    form.set("monto", p.monto);
    form.set("fecha", hoy());
    form.set("nota", p.nombre);
    form.set("idNuevo", crypto.randomUUID());
    empezar(async () => {
      const { guardado, error: fallo } = await guardarNueva(form, sinSenal());
      setUsando(undefined);
      if (guardado) alGuardar(guardado, p.nombre);
      else setErrorAtajo(fallo ?? "No pudimos cargarlo. Probá de nuevo.");
    });
  };

  const quitarAtajo = (id: string) => {
    const antes = plantillas;
    setPlantillas((ps) => ps.filter((p) => p.id !== id));
    empezar(async () => {
      if (!(await borrarPlantilla(id))) {
        setPlantillas(antes);
        setErrorAtajo("No pudimos quitar el atajo. Probá de nuevo.");
      }
    });
  };

  const cambiarTipo = (nuevo: TipoCarga) => {
    setTipo(nuevo);
    setCategoriaId("");
    setDestinoId("");
    setTecleadoDestino("");
    setEditando("sale");
  };

  return (
    <form action={accion} className="flex flex-col gap-5 px-4">
      {inicial ? (
        <input type="hidden" name="id" value={inicial.id} />
      ) : (
        <input type="hidden" name="idNuevo" value={idNuevo} />
      )}
      <input type="hidden" name="monto" value={tecleado} />
      <input
        type="hidden"
        name="montoDestino"
        value={llega && cambiaMoneda ? llega.toFixed(2).replace(".", ",") : ""}
      />
      <input type="hidden" name="fecha" value={fecha} />

      {!inicial && plantillas.length > 0 && (
        <Atajos
          plantillas={plantillas}
          categorias={categorias}
          simboloDe={simboloDe}
          usando={usando}
          alUsar={usarAtajo}
          alBorrar={quitarAtajo}
        />
      )}
      {errorAtajo && (
        <p role="alert" className="-mt-2 tipo-body-sm text-error">
          {errorAtajo}
        </p>
      )}

      {/* Tipo */}
      <div
        role="radiogroup"
        aria-label="Tipo de movimiento"
        className="grid grid-cols-3 gap-1 rounded-lg border border-borde bg-superficie p-1"
      >
        {TIPOS.map(({ valor, etiqueta }) => (
          <label key={valor} className="cursor-pointer">
            <input
              type="radio"
              name="tipo"
              value={valor}
              checked={tipo === valor}
              onChange={() => cambiarTipo(valor)}
              className="peer sr-only"
            />
            <span className="flex h-10 items-center justify-center rounded-md text-texto-secundario transition-colors peer-checked:bg-superficie-elevada peer-checked:font-semibold peer-checked:text-texto peer-focus-visible:ring-3 peer-focus-visible:ring-marca/50">
              {etiqueta}
            </span>
          </label>
        ))}
      </div>

      {/* Monto: lo que sale y, si cambia la moneda, lo que llega */}
      <div className="flex flex-col items-center gap-1" aria-live="polite">
        <button
          type="button"
          onClick={() => setEditando("sale")}
          aria-label={`Monto: ${simbolo(moneda)} ${mostrar(tecleado)}`}
          className={cn(
            "flex items-baseline gap-2 rounded-lg px-3",
            cambiaMoneda && !escribiendoLlega && "bg-superficie-elevada",
          )}
        >
          <span className="tipo-h2 text-texto-terciario">
            {simbolo(moneda)}
          </span>
          <span
            className={cn(
              "tipo-display tabular-nums",
              !conMonto && "text-texto-terciario",
            )}
          >
            {mostrar(tecleado)}
          </span>
        </button>

        {cambiaMoneda && monedaDestino ? (
          <>
            <ArrowDown aria-hidden className="size-4 text-texto-terciario" />
            <button
              type="button"
              onClick={() => setEditando("llega")}
              aria-label="Cuánto llegó"
              className={cn(
                "flex items-baseline gap-2 rounded-lg px-3",
                escribiendoLlega && "bg-superficie-elevada",
              )}
            >
              <span className="tipo-body text-texto-terciario">
                Llega {simbolo(monedaDestino)}
              </span>
              <span
                className={cn(
                  "tipo-h2 tabular-nums",
                  !tecleadoDestino && "text-texto-terciario",
                )}
              >
                {tecleadoDestino
                  ? mostrar(tecleadoDestino)
                  : estimado
                    ? formatearDinero(dinero(estimado, monedaDestino), {
                        decimales: 2,
                      }).replace(/^\S+ /, "")
                    : "0"}
              </span>
            </button>
            <p className="min-h-4 tipo-caption text-texto-terciario">
              {tecleadoDestino && llega?.greaterThan(0) && conMonto
                ? `Te sale a ${formatearDinero(
                    dinero(
                      moneda === "ARS" ? monto.div(llega) : llega.div(monto),
                      "ARS",
                    ),
                  )} por dólar`
                : estimado && mep
                  ? `Estimado al MEP de hoy (${formatearDinero(dinero(mep, "ARS"))}). Tocá “Llega” para corregirlo.`
                  : "Tocá “Llega” para escribir cuánto te acreditaron"}
            </p>
          </>
        ) : (
          <p className="min-h-4 tipo-caption text-texto-terciario">
            {mep && conMonto
              ? `≈ ${formatearDinero(
                  dinero(
                    convertir(monto, moneda, mep),
                    moneda === "ARS" ? "USD" : "ARS",
                  ),
                  { decimales: 2 },
                )} al MEP de hoy`
              : null}
          </p>
        )}
      </div>

      {/* Cuenta (o desde/hacia): define la moneda */}
      <fieldset className="flex flex-col gap-2">
        <legend className={`${ETIQUETA} mb-2`}>
          {transferencia
            ? "Desde"
            : tipo === "ingreso"
              ? "A la cuenta"
              : "Cuenta"}
        </legend>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {cuentas.map((c) => (
            <Opcion
              key={c.id}
              name="cuenta"
              value={c.id}
              checked={cuentaId === c.id}
              onChange={() => {
                setCuentaId(c.id);
                if (destinoId === c.id) setDestinoId("");
              }}
            >
              {c.nombre}
              <span className="tipo-caption text-texto-terciario">
                {c.moneda}
              </span>
            </Opcion>
          ))}
        </div>
      </fieldset>

      {transferencia ? (
        <fieldset className="flex flex-col gap-2">
          <legend className={`${ETIQUETA} mb-2`}>Hacia</legend>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            {cuentas.map((c) => (
              <Opcion
                key={c.id}
                name="destino"
                value={c.id}
                checked={destinoId === c.id}
                disabled={c.id === cuentaId}
                onChange={() => {
                  setDestinoId(c.id);
                  setTecleadoDestino("");
                }}
              >
                {c.nombre}
                <span className="tipo-caption text-texto-terciario">
                  {c.moneda}
                </span>
              </Opcion>
            ))}
          </div>
          <p className="tipo-caption text-texto-terciario">
            No cuenta como gasto ni ingreso: la plata sigue siendo tuya.
          </p>
        </fieldset>
      ) : (
        <fieldset className="flex flex-col gap-2">
          <legend className={`${ETIQUETA} mb-2`}>Categoría</legend>
          <div className="grid grid-cols-4 gap-2">
            {categorias.map((c) => {
              const Icono = iconoDeCategoria(c.nombre);
              return (
                <label key={c.id} className="cursor-pointer">
                  <input
                    type="radio"
                    name="categoria"
                    value={c.id}
                    checked={categoriaId === c.id}
                    onChange={() => setCategoriaId(c.id)}
                    className="peer sr-only"
                  />
                  <span className="flex h-16 flex-col items-center justify-center gap-1 rounded-lg border border-borde bg-superficie px-1 text-texto-secundario transition-colors peer-checked:border-marca peer-checked:bg-marca/15 peer-checked:text-texto peer-focus-visible:ring-3 peer-focus-visible:ring-marca/50 [&_svg]:text-texto-terciario peer-checked:[&_svg]:text-marca">
                    <Icono aria-hidden className="size-5" />
                    <span className="w-full text-center text-[0.625rem] leading-tight tracking-tight">
                      {c.nombre}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      {/* Fecha y nota */}
      <fieldset className="flex flex-col gap-2">
        <legend className={`${ETIQUETA} mb-2`}>Fecha</legend>
        <div className="flex flex-wrap items-center gap-2">
          <Opcion
            name="dia"
            value="hoy"
            checked={fecha === hoy()}
            onChange={() => setFecha(hoy())}
          >
            Hoy
          </Opcion>
          <Opcion
            name="dia"
            value="ayer"
            checked={fecha === ayer()}
            onChange={() => setFecha(ayer())}
          >
            Ayer
          </Opcion>
          <input
            type="date"
            aria-label="Otra fecha"
            value={fecha}
            max={hoy()}
            onChange={(e) => e.target.value && setFecha(e.target.value)}
            className={cn(
              "h-11 rounded-full border border-borde-fuerte bg-transparent px-4 text-texto-secundario [color-scheme:dark]",
              fecha !== hoy() &&
                fecha !== ayer() &&
                "border-marca bg-marca/15 text-texto",
            )}
          />
          {!conNota && (
            <Button
              type="button"
              variant="ghost"
              className="h-11 text-texto-secundario"
              onClick={() => {
                setConNota(true);
                setNotaPedida(true);
              }}
            >
              + Nota
            </Button>
          )}
        </div>
        {conNota && (
          <input
            name="nota"
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            placeholder="Ej.: cumple de Juli"
            maxLength={140}
            // Solo si la pidió con "+ Nota": un atajo que la completa no
            // tiene que abrir el teclado del sistema.
            autoFocus={notaPedida}
            aria-label="Nota"
            className="h-12 w-full rounded-lg border border-borde-fuerte bg-superficie px-4 text-texto outline-none placeholder:text-texto-terciario focus-visible:border-marca focus-visible:ring-3 focus-visible:ring-marca/50"
          />
        )}
      </fieldset>

      {/* Teclado propio: siempre coma decimal, sin el teclado del sistema */}
      <div className="grid grid-cols-3 gap-2">
        {TECLAS.map((tecla) => (
          <button
            key={tecla}
            type="button"
            onClick={() =>
              (escribiendoLlega ? setTecleadoDestino : setTecleado)((t) =>
                teclear(t, tecla),
              )
            }
            aria-label={tecla === "borrar" ? "Borrar" : undefined}
            className="flex h-12 items-center justify-center rounded-lg text-2xl font-semibold tabular-nums transition-transform select-none hover:bg-superficie-elevada active:scale-95 active:bg-superficie-elevada"
          >
            {tecla === "borrar" ? (
              <Delete aria-hidden className="size-6" />
            ) : (
              tecla
            )}
          </button>
        ))}
      </div>

      {!inicial && !transferencia && (
        <div className="flex flex-col gap-3 rounded-card border border-borde bg-superficie p-4">
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span>
              <span className="block font-semibold">Guardar como atajo</span>
              <span className="block tipo-caption text-texto-terciario">
                Para cargarlo de un toque la próxima vez
              </span>
            </span>
            <input
              type="checkbox"
              name="atajo"
              checked={comoAtajo}
              onChange={(e) => {
                setComoAtajo(e.target.checked);
                // Arranca con lo más probable: la nota o la categoría.
                if (e.target.checked && !nombreAtajo) {
                  setNombreAtajo(
                    nota.trim() ||
                      categorias.find((c) => c.id === categoriaId)?.nombre ||
                      "",
                  );
                }
              }}
              className="peer sr-only"
            />
            <span
              aria-hidden
              className="relative h-7 w-12 shrink-0 rounded-full bg-superficie-elevada transition-colors peer-checked:bg-marca peer-focus-visible:ring-3 peer-focus-visible:ring-marca/50 after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-texto after:transition-transform peer-checked:after:translate-x-5"
            />
          </label>
          {comoAtajo && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              className="flex flex-col gap-3 overflow-hidden"
            >
              <input
                name="nombreAtajo"
                value={nombreAtajo}
                onChange={(e) => setNombreAtajo(e.target.value)}
                placeholder="Nombre del atajo, ej.: Café"
                maxLength={40}
                aria-label="Nombre del atajo"
                className="h-12 w-full rounded-lg border border-borde-fuerte bg-fondo px-4 text-texto outline-none placeholder:text-texto-terciario focus-visible:border-marca focus-visible:ring-3 focus-visible:ring-marca/50"
              />
              <label className="flex cursor-pointer items-center gap-3 text-texto-secundario">
                <input
                  type="checkbox"
                  name="recordarMonto"
                  checked={recordarMonto}
                  onChange={(e) => setRecordarMonto(e.target.checked)}
                  className="size-5 accent-[#10B981]"
                />
                Recordar el monto (si varía, dejalo sin tildar)
              </label>
            </motion.div>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="text-error">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-2">
        <Button
          type="submit"
          size="lg"
          disabled={!!falta || guardando}
          // El lector de pantalla dice qué falta junto con el botón.
          aria-describedby={falta ? "falta-para-guardar" : undefined}
        >
          {guardando
            ? "Guardando…"
            : inicial
              ? "Guardar cambios"
              : `Guardar ${nombreTipo}`}
        </Button>
        <p
          id="falta-para-guardar"
          className="min-h-4 text-center tipo-caption text-texto-terciario"
        >
          {falta}
        </p>
      </div>
    </form>
  );
}
