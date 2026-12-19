const BLOQUE = "animate-pulse rounded bg-superficie-elevada";

/** Mientras carga: la forma del Inicio, sin números. */
export function EsqueletoInicio() {
  return (
    <div role="status" aria-busy="true" aria-label="Cargando el inicio">
      <div className="rounded-card border border-borde bg-superficie p-5">
        <div className={`h-3 w-28 ${BLOQUE}`} />
        <div className={`mt-4 h-10 w-48 ${BLOQUE}`} />
        <div className={`mt-2 h-4 w-32 ${BLOQUE}`} />
        <div className={`mt-5 h-20 w-full ${BLOQUE}`} />
        <div className={`mt-5 h-2 w-full rounded-full ${BLOQUE}`} />
      </div>
      <div className="mt-4 rounded-card border border-borde bg-superficie p-5">
        <div className={`h-5 w-24 ${BLOQUE}`} />
        <div className="mt-4 grid grid-cols-3 gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`h-9 ${BLOQUE}`} />
          ))}
        </div>
      </div>
    </div>
  );
}
