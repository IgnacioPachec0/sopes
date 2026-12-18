export interface FilaPosicion {
  ticker: string;
  descripcion: string;
  /** "320" o "4.500". */
  cantidad: string;
  /** Ya en la moneda elegida: "USD 2.410". */
  valor: string;
  /** Cuánto pesa en la cartera, entre 0 y 100. */
  peso: number;
}

/** Las posiciones, de la más grande a la más chica. */
export function ListaPosiciones({ filas }: { filas: FilaPosicion[] }) {
  return (
    <section aria-labelledby="titulo-posiciones">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 id="titulo-posiciones" className="font-heading text-lg font-bold">
          Posiciones{" "}
          <span className="tipo-caption font-normal text-texto-terciario">
            {filas.length}
          </span>
        </h2>
        <span className="tipo-caption text-texto-terciario">
          % de la cartera
        </span>
      </div>
      <ul className="divide-y divide-borde overflow-hidden rounded-card border border-borde bg-superficie">
        {filas.map((f) => (
          <li key={f.ticker} className="flex items-center gap-3 px-4 py-3">
            <span className="flex h-9 w-12 shrink-0 items-center justify-center rounded-lg bg-superficie-elevada font-mono text-xs font-bold text-texto-secundario">
              {f.ticker.slice(0, 5)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{f.descripcion}</p>
              <p className="tipo-caption text-texto-terciario tabular-nums">
                {f.cantidad}
              </p>
            </div>
            <div className="text-right">
              <p className="font-semibold tabular-nums">{f.valor}</p>
              <p className="tipo-caption text-texto-terciario tabular-nums">
                {f.peso < 1 ? "<1" : Math.round(f.peso)}%
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
