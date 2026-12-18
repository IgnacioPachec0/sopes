"use client";

import { ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type ReactNode, useId, useState } from "react";

/** Las cuentas archivadas, cerradas por defecto: casi nunca hace falta verlas. */
export function Archivadas({
  cantidad,
  children,
}: {
  cantidad: number;
  children: ReactNode;
}) {
  const [abierta, setAbierta] = useState(false);
  const id = useId();
  return (
    <section className="mb-6">
      <button
        type="button"
        aria-expanded={abierta}
        aria-controls={id}
        onClick={() => setAbierta((a) => !a)}
        className="flex h-11 w-full items-center justify-between rounded-lg text-texto-secundario"
      >
        <span className="font-semibold">
          Archivadas <span className="text-texto-terciario">· {cantidad}</span>
        </span>
        <motion.span animate={{ rotate: abierta ? 180 : 0 }} aria-hidden>
          <ChevronDown className="size-5" />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {abierta && (
          <motion.div
            id={id}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="pt-2">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
