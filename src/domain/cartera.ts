import Decimal from "decimal.js";
import type { Dinero } from "@/domain/dinero";
import { patrimonioEnUsd } from "@/domain/patrimonio";
import type { Posicion, Saldo } from "@/domain/puertos/broker";

export type ResultadoSync = "ok" | "rechazada" | "error";

/** Lo último que se sincronizó de un broker. */
export interface Cartera {
  broker: string;
  posiciones: Posicion[];
  saldos: Saldo[];
  /** Instante ISO de la última sincronización exitosa, si hubo. */
  actualizadaEn?: string;
  /** Cómo terminó el último intento, exitoso o no. */
  ultimoIntento?: { resultado: ResultadoSync; terminadoEn: string };
}

/** Cuánto había en una cartera al cierre de un día, por moneda. */
export interface FotoCartera {
  broker: string;
  /** YYYY-MM-DD, en Argentina. */
  fecha: string;
  montos: Dinero[];
}

/**
 * Lo que había en las carteras al cierre de un período: de cada broker, la
 * última foto entre `desde` y `hasta`. Un broker sin fotos en el período (no
 * estaba conectado) no suma.
 */
export function carterasAlCierre(
  fotos: FotoCartera[],
  { desde, hasta }: { desde: string; hasta: string },
): Dinero[] {
  const ultima = new Map<string, FotoCartera>();
  for (const foto of fotos) {
    if (foto.fecha < desde || foto.fecha > hasta) continue;
    const previa = ultima.get(foto.broker);
    if (!previa || foto.fecha > previa.fecha) ultima.set(foto.broker, foto);
  }
  return [...ultima.values()].flatMap((f) => f.montos);
}

/** Todo lo de la cartera, también la plata sin invertir, en USD al MEP. */
export function totalCarteraUsd(cartera: Cartera, mep: Decimal): Dinero {
  return patrimonioEnUsd(
    [
      ...cartera.posiciones.map((p) => p.valuacion),
      ...cartera.saldos.map((s) => s.dinero),
    ],
    mep,
  );
}

const NOMBRES: [RegExp, string][] = [
  [/cedear/i, "CEDEARs"],
  [/acci/i, "Acciones AR"],
  [/bono|t[ií]tulo|letra|lecap|soberan/i, "Bonos"],
  [/obligaci|^on/i, "ONs"],
  [/fci|fondo/i, "FCI"],
  [/cauci/i, "Cauciones"],
];

/** El nombre del tipo de activo como lo muestra Sopes ("CEDEARS" → "CEDEARs"). */
export function nombreDeClase(clase: string | undefined): string {
  const limpia = (clase ?? "").trim();
  if (!limpia) return "Otros";
  return (
    NOMBRES.find(([patron]) => patron.test(limpia))?.[1] ??
    limpia.charAt(0).toUpperCase() + limpia.slice(1).toLowerCase()
  );
}

export const CLASE_EFECTIVO = "Cash";

export interface PorClase {
  clase: string;
  usd: Decimal;
  /** Entre 0 y 1. */
  proporcion: number;
}

/**
 * Cuánto hay en cada tipo de activo, de mayor a menor. La plata sin invertir
 * va como "Cash", al final. Los negativos (un descubierto) no se reparten.
 */
export function distribucionPorClase(
  cartera: Cartera,
  mep: Decimal,
): PorClase[] {
  const enUsd = (d: Dinero) => patrimonioEnUsd([d], mep).monto;
  const porClase = new Map<string, Decimal>();
  for (const p of cartera.posiciones) {
    const clase = nombreDeClase(p.clase);
    porClase.set(
      clase,
      (porClase.get(clase) ?? new Decimal(0)).plus(enUsd(p.valuacion)),
    );
  }
  const efectivo = cartera.saldos.reduce(
    (total, s) => total.plus(enUsd(s.dinero)),
    new Decimal(0),
  );

  const clases = [...porClase.entries()]
    .sort(([, a], [, b]) => b.comparedTo(a))
    .concat([[CLASE_EFECTIVO, efectivo]])
    .filter(([, usd]) => usd.greaterThan(0));
  const total = clases.reduce((t, [, usd]) => t.plus(usd), new Decimal(0));
  return clases.map(([clase, usd]) => ({
    clase,
    usd,
    proporcion: total.isZero() ? 0 : usd.div(total).toNumber(),
  }));
}
