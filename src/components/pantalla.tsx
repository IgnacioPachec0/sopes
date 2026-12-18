import type { ReactNode } from "react";

/** Encabezado común de las pantallas, como el del prototipo. */
export function Pantalla({
  titulo,
  accesorio,
  children,
}: {
  titulo: string;
  /** Lo que va a la derecha del título (el chip MEP y USD | ARS). */
  accesorio?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <header className="mb-6 flex min-h-11 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- SVG chico y estático */}
          <img
            src="/brand/companero.svg"
            alt=""
            width={23}
            height={23}
            className="size-[23px] shrink-0"
          />
          <h1 className="truncate font-heading text-xl font-extrabold">
            {titulo}
          </h1>
        </div>
        {accesorio}
      </header>
      {children}
    </>
  );
}
