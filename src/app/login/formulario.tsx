"use client";

import { useActionState } from "react";
import {
  type EstadoLogin,
  pedirCodigo,
  verificarCodigo,
} from "@/app/login/acciones";
import { Button } from "@/components/ui/button";

const CAMPO =
  "h-12 w-full rounded-lg border border-borde-fuerte bg-superficie px-4 text-texto outline-none focus-visible:border-marca focus-visible:ring-3 focus-visible:ring-marca/50";

async function ingresar(
  estado: EstadoLogin,
  datos: FormData,
): Promise<EstadoLogin> {
  switch (datos.get("paso")) {
    case "codigo":
      return verificarCodigo(estado, datos);
    case "volver":
      return {};
    default:
      return pedirCodigo(estado, datos);
  }
}

export function FormularioLogin() {
  const [{ email, error }, accion, enviando] = useActionState(ingresar, {});

  return (
    <form action={accion} className="flex flex-col gap-4">
      {email ? (
        <>
          <p className="text-texto-secundario">
            Si <strong className="text-texto">{email}</strong> está invitado, te
            llega un código por mail.
          </p>
          <label htmlFor="codigo" className="font-semibold">
            Código
          </label>
          <input
            key="codigo"
            id="codigo"
            name="codigo"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={12}
            required
            autoFocus
            aria-describedby={error ? "error" : undefined}
            className={`${CAMPO} text-center tracking-[0.4em] tabular-nums`}
          />
        </>
      ) : (
        <>
          <label htmlFor="email" className="font-semibold">
            Email
          </label>
          <input
            key="email"
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            aria-describedby={error ? "error" : undefined}
            className={CAMPO}
          />
        </>
      )}
      {error && (
        <p id="error" role="alert" className="text-error">
          {error}
        </p>
      )}
      <Button
        type="submit"
        size="lg"
        name="paso"
        value={email ? "codigo" : "email"}
        disabled={enviando}
      >
        {email ? "Entrar" : "Mandame el código"}
      </Button>
      {email && (
        <Button
          type="submit"
          variant="ghost"
          name="paso"
          value="volver"
          formNoValidate
          disabled={enviando}
        >
          Usar otro email
        </Button>
      )}
    </form>
  );
}
