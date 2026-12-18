/** Lo que se ve mientras cargan los saldos. */
export function EsqueletoCuentas() {
  return (
    <div aria-busy="true" aria-label="Cargando cuentas" className="mb-6">
      <div className="mb-2 h-4 w-28 animate-pulse rounded bg-superficie-elevada" />
      <div className="divide-y divide-borde rounded-card border border-borde bg-superficie">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center justify-between px-5 py-4">
            <div className="space-y-2">
              <div className="h-4 w-24 animate-pulse rounded bg-superficie-elevada" />
              <div className="h-3 w-16 animate-pulse rounded bg-superficie-elevada" />
            </div>
            <div className="h-4 w-20 animate-pulse rounded bg-superficie-elevada" />
          </div>
        ))}
      </div>
    </div>
  );
}
