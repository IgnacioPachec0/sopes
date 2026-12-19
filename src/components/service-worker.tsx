"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { cola, DATOS_GUARDADOS } from "@/components/movimientos/cola";

/**
 * Registra el service worker (public/sw.js) que deja abrir la app sin señal.
 * Solo con HTTPS (producción y previews): en desarrollo, con http://localhost,
 * un cache de por medio confunde.
 */
export function ServiceWorker() {
  const pathname = usePathname();

  useEffect(() => {
    if (location.protocol !== "https:") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch(() => {
        // Sin service worker la app anda igual, solo que no sin señal.
      });
  }, []);

  useEffect(() => {
    // Al llegar al login (cerrar sesión, borrar la cuenta o sesión vencida),
    // se borra todo lo guardado en el celular: tiene datos personales. El service
    // worker hace lo mismo en las navegaciones completas; esto cubre las que
    // hace Next sin recargar.
    if (pathname !== "/login") return;
    // Lo guardado para cargar sin señal tampoco es del próximo usuario.
    cola.vaciar();
    localStorage.removeItem(DATOS_GUARDADOS);
    if (!("caches" in window)) return;
    caches
      .keys()
      .then((nombres) =>
        Promise.all(
          nombres
            .filter((n) => n.startsWith("sopes-paginas-"))
            .map((n) => caches.delete(n)),
        ),
      )
      .catch(() => {});
  }, [pathname]);

  return null;
}
