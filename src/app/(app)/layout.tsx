import type { ReactNode } from "react";
import { BarraInferior } from "@/components/barra-inferior";
import { EnviarPendientes } from "@/components/enviar-pendientes";
import { SinSenal } from "@/components/sin-senal";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SinSenal />
      <main className="mx-auto w-full max-w-md px-5 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-[calc(env(safe-area-inset-bottom)+7rem)]">
        {children}
      </main>
      <BarraInferior />
      <EnviarPendientes />
    </>
  );
}
