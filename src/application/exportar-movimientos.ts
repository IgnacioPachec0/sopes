import { aCsv } from "@/domain/csv";
import type { Movimiento } from "@/domain/movimiento";
import type {
  LectorCategorias,
  LectorCuentas,
  RepositorioMovimientos,
} from "@/domain/puertos/repositorios";

const ENCABEZADO = [
  "Fecha",
  "Tipo",
  "Cuenta",
  "Categoría",
  "Monto",
  "Moneda",
  "Cuenta destino",
  "Monto destino",
  "Moneda destino",
  "Nota",
  "MEP",
  "Monto en USD",
];

const TIPO: Record<Movimiento["tipo"], string> = {
  gasto: "Gasto",
  ingreso: "Ingreso",
  transferencia: "Transferencia",
};

// Desde el principio de los tiempos: el CSV lleva toda la historia.
const TODO = { desde: "1900-01-01", hasta: "9999-12-31" };

/** El monto en USD al MEP del día; vacío si no se guardó el MEP. */
function enUsd(m: Movimiento): string {
  if (m.tipo === "transferencia") return "";
  if (m.dinero.moneda === "USD") return m.dinero.monto.toFixed(2);
  return m.cotizacionMep?.greaterThan(0)
    ? m.dinero.monto.div(m.cotizacionMep).toFixed(2)
    : "";
}

export interface Exportacion {
  nombreArchivo: string;
  contenido: string;
}

/**
 * Todos los movimientos del usuario en un CSV, del más viejo al más nuevo,
 * para abrir en una planilla. Los montos van con punto decimal y sin signo:
 * el signo lo da el tipo, como en la base.
 */
export function exportarMovimientos(deps: {
  movimientos: RepositorioMovimientos;
  cuentas: LectorCuentas;
  categorias: LectorCategorias;
}) {
  return async (hoy: string): Promise<Exportacion> => {
    const [movimientos, cuentas, categorias] = await Promise.all([
      deps.movimientos.listar(TODO),
      deps.cuentas.listar(),
      deps.categorias.listar(),
    ]);
    const cuenta = new Map(cuentas.map((c) => [c.id, c.nombre]));
    const categoria = new Map(categorias.map((c) => [c.id, c.nombre]));

    const filas = movimientos.toReversed().map((m) => {
      const t = m.tipo === "transferencia" ? m : undefined;
      return [
        m.fecha,
        TIPO[m.tipo],
        cuenta.get(m.cuentaId) ?? "",
        m.tipo === "transferencia"
          ? ""
          : (categoria.get(m.categoriaId ?? "") ?? ""),
        m.dinero.monto.toFixed(2),
        m.dinero.moneda,
        t ? (cuenta.get(t.cuentaDestinoId) ?? "") : "",
        t ? t.dineroDestino.monto.toFixed(2) : "",
        t ? t.dineroDestino.moneda : "",
        m.nota,
        m.cotizacionMep?.toFixed(2) ?? "",
        enUsd(m),
      ];
    });

    return {
      nombreArchivo: `sopes-movimientos-${hoy}.csv`,
      contenido: aCsv([ENCABEZADO, ...filas]),
    };
  };
}
