// Service worker de Sopes: deja abrir la app sin señal.
//
// - Páginas (navegaciones): primero la red; si no hay, la última copia que se
//   vio. Si nunca se vio esa página, la pantalla "Sin señal".
// - Archivos de _next/static: llevan un hash en el nombre y no cambian nunca,
//   así que se sirven del cache sin preguntar.
// - Íconos, logos y el manifest: del cache, y se actualizan por detrás.
// - Todo lo demás (Server Actions, datos RSC, la descarga del CSV) pasa
//   derecho: los reintentos sin señal los maneja Next (experimental.useOffline).
//
// Las páginas guardadas tienen datos personales: cuando el servidor manda al
// login (cerrar sesión, borrar la cuenta o sesión vencida), se borran.

const VERSION = "v1";
const PAGINAS = `sopes-paginas-${VERSION}`;
const ESTATICOS = `sopes-estaticos-${VERSION}`;
const SIN_SENAL = "/sin-senal.html";

self.addEventListener("install", (evento) => {
  evento.waitUntil(
    caches
      .open(ESTATICOS)
      .then((cache) =>
        cache.addAll([SIN_SENAL, "/brand/companero.svg", "/brand/favicon.svg"]),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (evento) => {
  // Borra los caches de versiones anteriores.
  evento.waitUntil(
    caches
      .keys()
      .then((nombres) =>
        Promise.all(
          nombres
            .filter(
              (n) =>
                n.startsWith("sopes-") && ![PAGINAS, ESTATICOS].includes(n),
            )
            .map((n) => caches.delete(n)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (evento) => {
  const { request } = evento;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // La descarga del CSV no se guarda nunca.
  if (url.pathname === "/movimientos/exportar") return;

  if (request.mode === "navigate") {
    evento.respondWith(navegar(request, url));
  } else if (url.pathname.startsWith("/_next/static/")) {
    evento.respondWith(primeroCache(request));
  } else if (
    url.pathname.startsWith("/brand/") ||
    url.pathname === "/manifest.webmanifest"
  ) {
    evento.respondWith(cacheYActualizar(request, evento));
  }
});

async function navegar(request, url) {
  try {
    const respuesta = await fetch(request);
    // Una navegación que redirige vuelve "opaca" (no se ve a dónde): en esta
    // app es el proxy mandando al login o saliendo de él. En los dos casos, y
    // al abrir el login, se borran las páginas guardadas.
    if (url.pathname === "/login" || respuesta.type === "opaqueredirect") {
      await caches.delete(PAGINAS);
    } else if (respuesta.ok) {
      const cache = await caches.open(PAGINAS);
      await cache.put(url.pathname + url.search, respuesta.clone());
    }
    return respuesta;
  } catch {
    const cache = await caches.open(PAGINAS);
    const guardada =
      (await cache.match(url.pathname + url.search)) ??
      (await cache.match(url.pathname, { ignoreSearch: true }));
    return guardada ?? (await caches.match(SIN_SENAL)) ?? Response.error();
  }
}

async function primeroCache(request) {
  const guardada = await caches.match(request);
  if (guardada) return guardada;
  const respuesta = await fetch(request);
  if (respuesta.ok) {
    const cache = await caches.open(ESTATICOS);
    await cache.put(request, respuesta.clone());
  }
  return respuesta;
}

async function cacheYActualizar(request, evento) {
  const cache = await caches.open(ESTATICOS);
  const guardada = await cache.match(request);
  const nueva = fetch(request)
    .then((respuesta) => {
      if (respuesta.ok) cache.put(request, respuesta.clone());
      return respuesta;
    })
    .catch(() => undefined);
  if (guardada) {
    evento.waitUntil(nueva);
    return guardada;
  }
  return (await nueva) ?? Response.error();
}
