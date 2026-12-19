import type { Metadata } from "next";
import { Suspense } from "react";
import { PasoBienvenida } from "./paso";

export const metadata: Metadata = { title: "Bienvenida" };

/**
 * La bienvenida de 3 pasos: hola, primeras cuentas y conectar PPI (opcional).
 * El paso va en la URL (?paso=2), así "atrás" del navegador funciona solo.
 * Va fuera de (app) para no mostrar la barra de abajo mientras dura.
 */
export default function BienvenidaPage({
  searchParams,
}: PageProps<"/bienvenida">) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pt-[calc(env(safe-area-inset-top)+2rem)] pb-[calc(env(safe-area-inset-bottom)+2rem)]">
      <Suspense>
        <PasoBienvenida pasoPedido={searchParams.then((p) => p.paso)} />
      </Suspense>
    </main>
  );
}
