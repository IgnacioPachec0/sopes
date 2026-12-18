import type { MovimientosDelMes } from "@/application/listar-movimientos";
import { type Dinero, formatearDinero, type Moneda } from "@/domain/dinero";
import { nombreDelDia } from "@/domain/fecha";
import { efectoEn, type Movimiento } from "@/domain/movimiento";
import { aOtraMoneda } from "@/domain/patrimonio";

/**
 * Un movimiento listo para mostrar. Solo textos y números en texto, así puede
 * viajar del servidor al navegador (un Decimal no puede).
 */
export interface FilaMovimiento {
  id: string;
  tipo: Movimiento["tipo"];
  fecha: string;
  /** "Hoy", "Ayer" o "Jue 3 dic". */
  dia: string;
  titulo: string;
  detalle: string;
  /** Para el ícono y su color. */
  categoria?: string;
  monto: string;
  equivalente?: string;
  /** En la moneda elegida y con signo, para el total del día. */
  efecto?: string;
  /** Título, detalle y nota en minúsculas y sin tildes. */
  busqueda: string;
  /** Lo que muestra el detalle, en orden. */
  campos: { etiqueta: string; valor: string }[];
  /** Los valores tal cual, para abrir el formulario al editar. */
  edicion: Edicion;
}

/** Un movimiento como lo deja el formulario: montos como se teclean ("1500,5"). */
export interface Edicion {
  id: string;
  tipo: Movimiento["tipo"];
  cuentaId: string;
  cuentaDestinoId?: string;
  categoriaId?: string;
  monto: string;
  montoDestino?: string;
  fecha: string;
  nota: string;
}

const tecleado = (d: Dinero) => d.monto.toFixed().replace(".", ",");

function aEdicion(m: Movimiento): Edicion {
  const comunes = {
    id: m.id,
    tipo: m.tipo,
    cuentaId: m.cuentaId,
    monto: tecleado(m.dinero),
    fecha: m.fecha,
    nota: m.nota,
  };
  return m.tipo === "transferencia"
    ? {
        ...comunes,
        cuentaDestinoId: m.cuentaDestinoId,
        montoDestino: tecleado(m.dineroDestino),
      }
    : { ...comunes, categoriaId: m.categoriaId };
}

const TIPO = {
  gasto: "Gasto",
  ingreso: "Ingreso",
  transferencia: "Transferencia",
} as const;

// El menos del prototipo es el signo tipográfico, no el guion.
const SIGNO = { gasto: "−", ingreso: "+", transferencia: "" } as const;

/** USD siempre con centavos; pesos solo si los tiene. */
function monto(d: Dinero, { redondo = false } = {}): string {
  const centavos = d.moneda === "USD" || (!redondo && !d.monto.isInteger());
  return formatearDinero(d, { decimales: centavos ? 2 : 0 });
}

export function sinTildes(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

const fechaLarga = (fecha: string) =>
  new Intl.DateTimeFormat("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${fecha}T12:00:00Z`));

/**
 * `hoy` es la fecha de Argentina (YYYY-MM-DD), para decir "Hoy" y "Ayer".
 * `moneda` es la que eligió el usuario para los totales.
 */
export function aFilas(
  { movimientos, cuentas, categorias, mep }: MovimientosDelMes,
  hoy: string,
  moneda: Moneda = "USD",
): FilaMovimiento[] {
  const cuenta = new Map(cuentas.map((c) => [c.id, c.nombre]));
  const categoria = new Map(categorias.map((c) => [c.id, c.nombre]));
  const nombreCuenta = (id: string) => cuenta.get(id) ?? "Cuenta borrada";

  return movimientos.map((m) => {
    const origen = nombreCuenta(m.cuentaId);
    const cotizacion = m.cotizacionMep ?? mep;
    const campos: FilaMovimiento["campos"] = [
      { etiqueta: "Tipo", valor: TIPO[m.tipo] },
    ];
    let titulo: string;
    let detalle: string;
    let nombreCategoria: string | undefined;
    let equivalente: string | undefined;

    if (m.tipo === "transferencia") {
      const destino = nombreCuenta(m.cuentaDestinoId);
      titulo = m.nota || `A ${destino}`;
      detalle = `Transferencia · ${origen}`;
      const cambiaMoneda = m.dineroDestino.moneda !== m.dinero.moneda;
      equivalente = cambiaMoneda
        ? monto(m.dineroDestino)
        : cotizacion &&
          monto(aOtraMoneda(m.dinero, cotizacion), { redondo: true });
      campos.push(
        { etiqueta: "Desde", valor: origen },
        { etiqueta: "Hacia", valor: destino },
      );
      if (cambiaMoneda)
        campos.push({ etiqueta: "Llegó", valor: monto(m.dineroDestino) });
    } else {
      nombreCategoria = m.categoriaId
        ? categoria.get(m.categoriaId)
        : undefined;
      titulo = m.nota || nombreCategoria || TIPO[m.tipo];
      detalle = `${m.nota && nombreCategoria ? nombreCategoria : TIPO[m.tipo]} · ${origen}`;
      equivalente =
        cotizacion &&
        monto(aOtraMoneda(m.dinero, cotizacion), { redondo: true });
      if (nombreCategoria)
        campos.push({ etiqueta: "Categoría", valor: nombreCategoria });
      campos.push({ etiqueta: "Cuenta", valor: origen });
    }

    campos.push({ etiqueta: "Fecha", valor: fechaLarga(m.fecha) });
    if (m.nota) campos.push({ etiqueta: "Nota", valor: m.nota });
    if (m.cotizacionMep)
      campos.push({
        etiqueta: "Dólar MEP del día",
        valor: formatearDinero({ monto: m.cotizacionMep, moneda: "ARS" }),
      });

    return {
      id: m.id,
      tipo: m.tipo,
      fecha: m.fecha,
      dia: nombreDelDia(m.fecha, hoy),
      titulo,
      detalle,
      categoria: nombreCategoria,
      monto: `${SIGNO[m.tipo]}${monto(m.dinero)}`,
      equivalente: equivalente || undefined,
      efecto: efectoEn(moneda, m, mep)?.toString(),
      busqueda: sinTildes(`${titulo} ${detalle} ${m.nota}`),
      campos,
      edicion: aEdicion(m),
    };
  });
}
