/**
 * La cola de cargas sin mandar: vive en el celular (localStorage), así un
 * gasto cargado sin señal sobrevive aunque se cierre la app. Cada carga lleva
 * el id que armó el navegador, y guardar es idempotente por id: mandarla dos
 * veces nunca la duplica.
 */

export interface CargaPendiente {
  id: string;
  /** Los campos del formulario, tal cual. */
  campos: [string, string][];
  /** Instante ISO en que se cargó. */
  cargadaEn: string;
}

/** Lo que devuelve mandar una carga al servidor. */
export type Resultado = "guardada" | "rechazada";

export interface Almacen {
  getItem(clave: string): string | null;
  setItem(clave: string, valor: string): void;
  removeItem(clave: string): void;
}

const CLAVE = "sopes.cola";

/** Lo último que se trajo para el sheet de carga, para abrirlo sin señal. */
export const DATOS_GUARDADOS = "sopes.datosCarga";

export function crearCola(almacen: () => Almacen | undefined) {
  const oyentes = new Set<() => void>();
  let enviando = false;

  const leer = (): CargaPendiente[] => {
    try {
      const crudo = almacen()?.getItem(CLAVE);
      return crudo ? (JSON.parse(crudo) as CargaPendiente[]) : [];
    } catch {
      return [];
    }
  };
  const escribir = (cargas: CargaPendiente[]) => {
    const a = almacen();
    if (!a) return;
    if (cargas.length === 0) a.removeItem(CLAVE);
    else a.setItem(CLAVE, JSON.stringify(cargas));
    oyentes.forEach((oir) => oir());
  };

  return {
    pendientes: leer,

    /** Guarda la carga. Si ya estaba (mismo id), no la repite. */
    encolar(carga: CargaPendiente) {
      const cargas = leer();
      if (!cargas.some((c) => c.id === carga.id)) escribir([...cargas, carga]);
    },

    quitar(id: string) {
      const cargas = leer();
      if (cargas.some((c) => c.id === id)) {
        escribir(cargas.filter((c) => c.id !== id));
      }
    },

    /** Para cerrar sesión: lo que quede no es del próximo usuario. */
    vaciar() {
      escribir([]);
    },

    /**
     * Manda las pendientes de a una, en el orden en que se cargaron. Una que
     * el servidor rechaza (por ejemplo, la cuenta se archivó) se descarta y se
     * cuenta. Si mandar falla, se corta: queda para la próxima.
     */
    async enviar(
      mandar: (carga: CargaPendiente) => Promise<Resultado>,
    ): Promise<{ guardadas: number; rechazadas: number }> {
      const cuenta = { guardadas: 0, rechazadas: 0 };
      if (enviando) return cuenta;
      enviando = true;
      try {
        for (const carga of leer()) {
          const resultado = await mandar(carga);
          this.quitar(carga.id);
          if (resultado === "guardada") cuenta.guardadas++;
          else cuenta.rechazadas++;
        }
      } catch {
        // Sin red o el servidor no respondió: queda en la cola.
      } finally {
        enviando = false;
      }
      return cuenta;
    },

    suscribir(oir: () => void) {
      oyentes.add(oir);
      return () => {
        oyentes.delete(oir);
      };
    },
  };
}

/** La cola del navegador. En el servidor no hay almacén: queda vacía. */
export const cola = crearCola(() =>
  typeof window === "undefined" ? undefined : window.localStorage,
);
