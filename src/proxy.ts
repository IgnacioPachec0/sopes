import { type NextRequest, NextResponse } from "next/server";
import { revisarSesion } from "@/infrastructure/supabase/sesion-proxy";

const LOGIN = "/login";

/** Sin sesión, solo se ve el login. Los datos, además, los protege RLS. */
export async function proxy(request: NextRequest) {
  const { autorizado, conSesion } = await revisarSesion(request);
  const enLogin = request.nextUrl.pathname === LOGIN;

  if (autorizado === enLogin) {
    const destino = new URL(enLogin ? "/" : LOGIN, request.url);
    return conSesion(NextResponse.redirect(destino));
  }
  return conSesion(NextResponse.next({ request }));
}

export const config = {
  // Todo, menos los archivos estáticos. El service worker y su pantalla "Sin
  // señal" se piden también sin sesión.
  matcher: [
    "/((?!_next/static|_next/image|brand/|manifest\\.webmanifest$|sw\\.js$|sin-senal\\.html$).*)",
  ],
};
