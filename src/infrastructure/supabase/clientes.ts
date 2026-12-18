import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { entorno } from "@/config/env";

/** Actúa como el usuario de la sesión: RLS aplica. Uno por pedido. */
export async function clienteDeSesion(): Promise<SupabaseClient> {
  // Primero las cookies: así Next.js sabe que esto es por pedido y no lo
  // ejecuta en el build, donde no hay variables de entorno (12-factor).
  const galletas = await cookies();
  const { NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY } = entorno();
  return createServerClient(
    NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => galletas.getAll(),
        setAll: (nuevas) => {
          try {
            for (const { name, value, options } of nuevas) {
              galletas.set(name, value, options);
            }
          } catch {
            // Un Server Component no puede escribir cookies: lo hace proxy.ts.
          }
        },
      },
    },
  );
}

/** Se saltea RLS. Solo para administrar usuarios, nunca para leer datos. */
export function clienteAdmin(): SupabaseClient {
  const { NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = entorno();
  return createClient(NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
