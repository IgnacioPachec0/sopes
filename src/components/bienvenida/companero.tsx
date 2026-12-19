"use client";

import { motion, useReducedMotion } from "motion/react";

/** El Compañero flota despacio, como quien respira: vivo sin distraer. */
export function CompaneroFlotando({ tamano = 160 }: { tamano?: number }) {
  const quieto = useReducedMotion();
  return (
    <motion.img
      src="/brand/companero.svg"
      alt=""
      width={tamano}
      height={tamano}
      style={{ width: tamano, height: tamano }}
      className="mx-auto"
      animate={quieto ? undefined : { y: [0, -8, 0] }}
      transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
    />
  );
}
