const BLOQUE = "animate-pulse rounded bg-superficie-elevada";

/** Lo que se ve mientras cargan los saldos: la misma forma que la pantalla. */
export function EsqueletoCuentas() {
  return (
    <div role="status" aria-busy="true" aria-label="Cargando cuentas">
      <div className="mb-6 rounded-card border border-borde bg-superficie p-5">
        <div className={`h-3 w-24 ${BLOQUE}`} />
        <div className={`mt-3 h-10 w-44 ${BLOQUE}`} />
        <div className={`mt-2 h-4 w-36 ${BLOQUE}`} />
      </div>
      <div className={`mb-3 h-5 w-20 ${BLOQUE}`} />
      <div className="flex flex-col gap-2">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="flex items-center gap-3 rounded-card border border-borde bg-superficie p-4"
          >
            <div className={`size-[33px] rounded-full ${BLOQUE}`} />
            <div className="flex-1 space-y-2">
              <div className={`h-4 w-24 ${BLOQUE}`} />
              <div className={`h-3 w-32 ${BLOQUE}`} />
            </div>
            <div className={`h-4 w-20 ${BLOQUE}`} />
          </div>
        ))}
      </div>
    </div>
  );
}
