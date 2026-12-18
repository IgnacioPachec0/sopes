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

/** Un mes calendario como YYYY-MM. */
export function esMesValido(mes: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(mes);
}

/** Del primer al último día del mes, inclusive. */
export function rangoDelMes(mes: string): { desde: string; hasta: string } {
  if (!esMesValido(mes)) throw new RangeError(`Mes inválido: ${mes}`);
  const [anio, numero] = mes.split("-").map(Number) as [number, number];
  // El día 0 del mes siguiente es el último de este.
  const ultimo = new Date(Date.UTC(anio, numero, 0)).getUTCDate();
  return {
    desde: `${mes}-01`,
    hasta: `${mes}-${String(ultimo).padStart(2, "0")}`,
  };
}

/** El mes `delta` meses antes (negativo) o después (positivo). */
export function moverMes(mes: string, delta: number): string {
  if (!esMesValido(mes)) throw new RangeError(`Mes inválido: ${mes}`);
  const [anio, numero] = mes.split("-").map(Number) as [number, number];
  const fecha = new Date(Date.UTC(anio, numero - 1 + delta, 1));
  return fecha.toISOString().slice(0, 7);
}

const capital = (texto: string) =>
  texto.charAt(0).toUpperCase() + texto.slice(1);

/** "Diciembre 2026". */
export function nombreDelMes(mes: string): string {
  const { desde } = rangoDelMes(mes);
  return capital(
    new Intl.DateTimeFormat("es-AR", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    })
      .format(new Date(`${desde}T12:00:00Z`))
      .replace(" de ", " "),
  );
}

/** "Hoy", "Ayer" o "Jue 3 dic", según `hoy` (YYYY-MM-DD). */
export function nombreDelDia(fecha: string, hoy: string): string {
  if (fecha === hoy) return "Hoy";
  const instante = new Date(`${fecha}T12:00:00Z`);
  const ayer = new Date(`${hoy}T12:00:00Z`);
  ayer.setUTCDate(ayer.getUTCDate() - 1);
  if (fecha === ayer.toISOString().slice(0, 10)) return "Ayer";
  const parte = (opciones: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("es-AR", { ...opciones, timeZone: "UTC" })
      .format(instante)
      .replace(".", "");
  return `${capital(parte({ weekday: "short" }))} ${instante.getUTCDate()} ${parte({ month: "short" })}`;
}
