/** Indica si es una fecha calendario real con formato YYYY-MM-DD. */
export function esFechaValida(fecha: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false;
  const instante = new Date(`${fecha}T00:00:00Z`);
  return (
    !Number.isNaN(instante.getTime()) &&
    instante.toISOString().startsWith(fecha)
  );
}

/** El día calendario de Argentina en ese instante, como YYYY-MM-DD. */
export function fechaEnArgentina(instante: Date): string {
  // en-CA escribe las fechas como YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
  }).format(instante);
}
