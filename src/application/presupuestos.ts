import type Decimal from "decimal.js";
import { crearPresupuesto, presupuestosVigentes } from "@/domain/presupuesto";
import type { RepositorioPresupuestos } from "@/domain/puertos/repositorios";

export interface TopeElegido {
  categoriaId: string;
  /** Sin monto, la categoría queda sin tope. */
  montoUsd?: Decimal;
}

/**
 * Guarda los topes de `mes` tal como quedaron en el formulario: fija los
 * nuevos o cambiados y quita los que se vaciaron. Valida todo antes de
 * guardar nada, así un tope inválido no deja el resto a medias.
 */
export function definirPresupuestos(deps: {
  presupuestos: RepositorioPresupuestos;
}) {
  return async (mes: string, topes: TopeElegido[]): Promise<void> => {
    const nuevos = topes.flatMap((t) =>
      t.montoUsd
        ? [
            crearPresupuesto({
              categoriaId: t.categoriaId,
              mes,
              montoUsd: t.montoUsd,
            }),
          ]
        : [],
    );
    const vigentes = new Map(
      presupuestosVigentes(await deps.presupuestos.listarHasta(mes), mes).map(
        (p) => [p.categoriaId, p.montoUsd],
      ),
    );
    for (const p of nuevos) {
      if (!vigentes.get(p.categoriaId)?.equals(p.montoUsd)) {
        await deps.presupuestos.fijar(p);
      }
    }
    for (const t of topes) {
      if (!t.montoUsd && vigentes.has(t.categoriaId)) {
        await deps.presupuestos.quitar(t.categoriaId);
      }
    }
  };
}
