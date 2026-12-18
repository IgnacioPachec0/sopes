"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

/** La primera vez, sin cuentas: el Compañero saluda y propone un solo paso. */
export function PrimerUso() {
  return (
    <section className="flex flex-col items-center px-4 pt-10 text-center">
      <motion.img
        src="/brand/companero.svg"
        alt=""
        width={160}
        height={160}
        className="size-40"
        // Flota despacio, como quien respira: vivo sin distraer.
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
      />
      <h2 className="mt-6 font-heading text-2xl font-extrabold">
        Hola, soy tu Compañero.
      </h2>
      <p className="mt-2 text-texto-secundario">
        Sumá tu primera cuenta y empezamos.
      </p>
      <Button asChild className="mt-8 h-12 w-full">
        <Link href="/cuentas">Agregar mi primera cuenta</Link>
      </Button>
      <p className="mt-4 tipo-caption text-texto-terciario">
        Después cargás gastos con el botón +
      </p>
    </section>
  );
}
