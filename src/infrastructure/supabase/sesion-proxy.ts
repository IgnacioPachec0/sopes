import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { entorno } from "@/config/env";

/** Renueva la sesión si hace falta y dice si el usuario puede entrar. */
export async function revisarSesion(request: NextRequest) {
  const {
    NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY,
    EMAILS_PERMITIDOS,
  } = entorno();

  const pendientes: ((respuesta: NextResponse) => void)[] = [];
  const cliente = createServerClient(
    NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (nuevas, encabezados) => {
          for (const { name, value } of nuevas)
            request.cookies.set(name, value);
          pendientes.push((respuesta) => {
            for (const { name, value, options } of nuevas) {
              respuesta.cookies.set(name, value, options);
            }
            for (const [clave, valor] of Object.entries(encabezados)) {
              respuesta.headers.set(clave, valor);
            }
          });
        },
      },
    },
  );

  // getClaims verifica la firma del token; getSession no.
  const { data } = await cliente.auth.getClaims();
  const email = data?.claims.email?.toLowerCase();

  return {
    autorizado: email !== undefined && EMAILS_PERMITIDOS.includes(email),
    /** Toda respuesta tiene que pasar por acá, o se pierde la sesión renovada. */
    conSesion(respuesta: NextResponse): NextResponse {
      for (const aplicar of pendientes) aplicar(respuesta);
      return respuesta;
    },
  };
}
