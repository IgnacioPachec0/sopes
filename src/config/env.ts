import { z } from "zod";

// En un .env, `CLAVE=` llega como cadena vacía: se trata como faltante.
const vacioEsFaltante = (valor: unknown) => (valor === "" ? undefined : valor);
const url = z.preprocess(vacioEsFaltante, z.url({ protocol: /^https?$/ }));
const texto = z.preprocess(vacioEsFaltante, z.string().min(1));

// "a@x.com, b@x.com" → ["a@x.com", "b@x.com"]
const emails = z.preprocess(
  (valor) =>
    typeof valor === "string"
      ? valor
          .split(",")
          .map((email) => email.trim().toLowerCase())
          .filter(Boolean)
      : valor,
  z.array(z.email()).min(1),
);

// Cómo se conecta la app a PPI. Las claves de cada usuario NO van acá: las
// carga en la app y van cifradas a Vault.
const esquemaPpi = z.object({
  PPI_API_BASE_URL: url,
  PPI_AUTHORIZED_CLIENT: texto,
  PPI_CLIENT_KEY: texto,
});

const esquemaBase = z.object({
  NEXT_PUBLIC_SUPABASE_URL: url,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: texto,
  SUPABASE_SERVICE_ROLE_KEY: texto,
  EMAILS_PERMITIDOS: emails,
});

export type Entorno = z.infer<typeof esquemaBase> & {
  ppi?: z.infer<typeof esquemaPpi>;
};

type Variables = Record<string, string | undefined>;

/** Valida la configuración. El error nombra las variables, nunca sus valores. */
export function leerEntorno(variables: Variables): Entorno {
  // PPI es opcional, pero todo o nada: a medio configurar es un error.
  const usaPpi = Object.keys(esquemaPpi.shape).some((k) => variables[k]);
  const base = esquemaBase.safeParse(variables);
  const ppi = usaPpi ? esquemaPpi.safeParse(variables) : undefined;

  if (!base.success || ppi?.success === false) {
    const nombres = [
      ...(base.error?.issues ?? []),
      ...(ppi?.error?.issues ?? []),
    ]
      .map((issue) => issue.path.join("."))
      .join(", ");
    throw new Error(
      `Variables de entorno faltantes o inválidas: ${nombres}. Ver .env.example.`,
    );
  }

  return { ...base.data, ppi: ppi?.data };
}

/** Único acceso a process.env de toda la app. */
export function entorno(): Entorno {
  return leerEntorno(process.env);
}
