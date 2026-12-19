const BLOQUE = "animate-pulse rounded bg-superficie-elevada";

/** Mientras cargan: la misma forma que la lista. */
export function EsqueletoMovimientos() {
  return (
    <div role="status" aria-busy="true" aria-label="Cargando movimientos">
      <div className={`mb-3 h-11 rounded-xl ${BLOQUE}`} />
      <div className="mb-4 flex gap-2">
        {[16, 18, 20, 28].map((ancho) => (
          <div
            key={ancho}
            className={`h-9 rounded-full ${BLOQUE}`}
            style={{ width: `${ancho * 4}px` }}
          />
        ))}
      </div>
      <div className={`mx-auto mb-4 h-5 w-32 ${BLOQUE}`} />
      {[2, 3].map((cantidad, dia) => (
        <div key={dia} className="mb-5">
          <div className={`mb-2 ml-1 h-4 w-12 ${BLOQUE}`} />
          <div className="divide-y divide-borde rounded-card border border-borde bg-superficie">
            {Array.from({ length: cantidad }, (_, i) => (
              <div key={i} className="flex items-center gap-3 px-4 py-3">
                <div className={`size-[33px] rounded-full ${BLOQUE}`} />
                <div className="flex-1 space-y-2">
                  <div className={`h-4 w-24 ${BLOQUE}`} />
                  <div className={`h-3 w-36 ${BLOQUE}`} />
                </div>
                <div className={`h-4 w-16 ${BLOQUE}`} />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
