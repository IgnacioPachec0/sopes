"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

/**
 * Con "reducir movimiento" activado en el sistema, las animaciones de Motion
 * dejan de desplazar y escalar: solo aparecen.
 */
export function MovimientoSuave({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
