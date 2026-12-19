/**
 * Arma un CSV según RFC 4180: separado por comas, filas con CRLF y comillas
 * dobles cuando hace falta. Empieza con la marca BOM para que Excel lea bien
 * las tildes.
 */
export function aCsv(filas: readonly (readonly string[])[]): string {
  return "\uFEFF" + filas.map((f) => f.map(celda).join(",")).join("\r\n");
}

function celda(valor: string): string {
  // Una celda que empieza con = + - @ (o tab/CR) Excel la toma como fórmula:
  // una nota como "=HYPERLINK(...)" se ejecutaría al abrir el archivo. Con un
  // apóstrofo adelante queda como texto (recomendación de OWASP).
  const seguro = /^[=+\-@\t\r]/.test(valor) ? `'${valor}` : valor;
  return /[",\r\n]/.test(seguro) ? `"${seguro.replaceAll('"', '""')}"` : seguro;
}
