import type { ReactNode } from "react";

/** Encabezado común de las pantallas. */
export function Pantalla({
  titulo,
  children,
}: {
  titulo: string;
  children: ReactNode;
}) {
  return (
    <>
      <header className="mb-6">
        <h1 className="tipo-h1">{titulo}</h1>
      </header>
      {children}
    </>
  );
}
