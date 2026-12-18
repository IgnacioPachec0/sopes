"use client";

import Image from "next/image";
import { useState } from "react";

/**
 * Logos por ticker de Financial Modeling Prep (público, sin clave). Pasan por
 * el optimizador de Next.js: el navegador los pide a Sopes, así el proveedor no
 * ve quién mira qué. Su dominio está habilitado en next.config.ts.
 */
const LOGO = (ticker: string) =>
  `https://financialmodelingprep.com/image-stock/${encodeURIComponent(ticker)}.png`;

/** El logo del activo; si no hay, el ticker en un recuadro. */
export function LogoActivo({ ticker }: { ticker: string }) {
  const [sinLogo, setSinLogo] = useState(false);
  const caja =
    "flex h-9 w-12 shrink-0 items-center justify-center rounded-lg bg-superficie-elevada";

  if (sinLogo) {
    return (
      <span
        aria-hidden
        className={`${caja} font-mono text-xs font-bold text-texto-secundario`}
      >
        {ticker.slice(0, 5)}
      </span>
    );
  }
  return (
    // Fondo blanco: muchos logos son oscuros y no se verían sobre el tema.
    <span aria-hidden className={`${caja} overflow-hidden bg-white p-1.5`}>
      <Image
        src={LOGO(ticker)}
        alt=""
        width={36}
        height={24}
        className="size-full object-contain"
        onError={() => setSinLogo(true)}
      />
    </span>
  );
}
