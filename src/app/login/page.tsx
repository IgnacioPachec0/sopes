import type { Metadata } from "next";
import Image from "next/image";
import { FormularioLogin } from "@/app/login/formulario";

export const metadata: Metadata = { title: "Entrar" };

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
      <header className="mb-8 text-center">
        <Image
          src="/brand/companero.svg"
          alt=""
          width={128}
          height={128}
          unoptimized
          priority
          className="mx-auto mb-4"
        />
        <h1 className="tipo-display">Sopes</h1>
        <p className="text-texto-secundario">Tu plata, clara.</p>
      </header>
      <FormularioLogin />
    </main>
  );
}
