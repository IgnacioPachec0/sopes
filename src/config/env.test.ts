import { describe, expect, it } from "vitest";
import { leerEntorno } from "@/config/env";

const base = {
  NEXT_PUBLIC_SUPABASE_URL: "http://localhost:54321",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "valor-de-prueba",
  SUPABASE_SERVICE_ROLE_KEY: "valor-de-prueba",
  EMAILS_PERMITIDOS: "ana@example.test",
};

describe("leerEntorno", () => {
  it("acepta Supabase sin PPI", () => {
    expect(leerEntorno({ ...base, PPI_API_BASE_URL: "" }).ppi).toBeUndefined();
  });

  it("acepta la URL de PPI", () => {
    expect(
      leerEntorno({ ...base, PPI_API_BASE_URL: "https://ppi.example.test" })
        .ppi,
    ).toEqual({ PPI_API_BASE_URL: "https://ppi.example.test" });
  });

  it("nombra lo que falta, incluidas las vacías", () => {
    expect(() =>
      leerEntorno({ ...base, SUPABASE_SERVICE_ROLE_KEY: "" }),
    ).toThrow("SUPABASE_SERVICE_ROLE_KEY");
  });

  it("rechaza una URL de PPI inválida", () => {
    expect(() => leerEntorno({ ...base, PPI_API_BASE_URL: "x" })).toThrow(
      "PPI_API_BASE_URL",
    );
  });

  it("normaliza la lista de emails", () => {
    const { EMAILS_PERMITIDOS } = leerEntorno({
      ...base,
      EMAILS_PERMITIDOS: " Ana@Example.test, beto@example.test,",
    });
    expect(EMAILS_PERMITIDOS).toEqual([
      "ana@example.test",
      "beto@example.test",
    ]);
  });

  it.each(["", " , ", "no-es-un-email"])(
    "rechaza una lista de emails inválida (%j)",
    (valor) => {
      expect(() => leerEntorno({ ...base, EMAILS_PERMITIDOS: valor })).toThrow(
        "EMAILS_PERMITIDOS",
      );
    },
  );

  it("no muestra valores en el error", () => {
    const leer = () =>
      leerEntorno({ ...base, NEXT_PUBLIC_SUPABASE_URL: "valor-secreto" });
    expect(leer).toThrow("NEXT_PUBLIC_SUPABASE_URL");
    expect(leer).not.toThrow("valor-secreto");
  });
});
