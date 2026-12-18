import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const SRC = fileURLToPath(new URL("../src", import.meta.url));

// Qué puede importar cada capa. Todo lo demás está prohibido.
const DOMINIO = [/^@\/domain\//, /^decimal\.js$/];
const APLICACION = [...DOMINIO, /^@\/application\//];
const PRESENTACION_PROHIBIDO = [
  /^@\/infrastructure\/(?!container$)/,
  /^@\/config\//,
  /^@supabase\//,
];

/** Imports (estáticos, dinámicos y require), con los relativos como "@/…". */
function importsDe(codigo: string, archivo: string): string[] {
  return ts
    .preProcessFile(codigo, true, true)
    .importedFiles.map(({ fileName }) =>
      fileName.startsWith(".")
        ? `@/${path.relative(SRC, path.resolve(path.dirname(archivo), fileName))}`
        : fileName,
    );
}

function archivos(carpeta: string): string[] {
  return readdirSync(path.join(SRC, carpeta), { recursive: true })
    .map((relativo) => path.join(SRC, carpeta, String(relativo)))
    .filter((a) => /\.tsx?$/.test(a) && !/\.test\.tsx?$/.test(a));
}

function infracciones(
  carpeta: string,
  prohibido: (importado: string) => boolean,
): string[] {
  return archivos(carpeta).flatMap((archivo) =>
    importsDe(readFileSync(archivo, "utf8"), archivo)
      .filter(prohibido)
      .map((i) => `${path.relative(SRC, archivo)} → ${i}`),
  );
}

const fueraDe = (permitidos: RegExp[]) => (importado: string) =>
  !permitidos.some((p) => p.test(importado));

describe("arquitectura", () => {
  it("encuentra los archivos que tiene que revisar", () => {
    for (const capa of ["domain", "application", "app", "components"]) {
      expect(archivos(capa).length).toBeGreaterThan(0);
    }
  });

  it("detecta imports prohibidos en cualquiera de sus formas", () => {
    const archivo = path.join(SRC, "domain/x.ts");
    const codigo = `
      import a from "@/infrastructure/logger";
      import { b } from "../infrastructure/container";
      export * from "node:fs";
      const c = import("@supabase/supabase-js");
    `;
    expect(importsDe(codigo, archivo).filter(fueraDe(DOMINIO))).toHaveLength(4);
  });

  it("domain no importa otras capas ni librerías de I/O", () => {
    expect(infracciones("domain", fueraDe(DOMINIO))).toEqual([]);
  });

  it("domain y application no hacen I/O con globales", () => {
    const conIO = [...archivos("domain"), ...archivos("application")].filter(
      (a) => /\bfetch\s*\(|\bprocess\./.test(readFileSync(a, "utf8")),
    );
    expect(conIO).toEqual([]);
  });

  it("application solo depende de domain", () => {
    expect(infracciones("application", fueraDe(APLICACION))).toEqual([]);
  });

  it.each(["app", "components"])(
    "%s accede a infrastructure solo por el container",
    (capa) => {
      expect(
        infracciones(capa, (i) =>
          PRESENTACION_PROHIBIDO.some((p) => p.test(i)),
        ),
      ).toEqual([]);
    },
  );

  it("process.env solo se lee en config/env.ts", () => {
    const lectores = archivos(".").filter((a) =>
      /process\.env/.test(readFileSync(a, "utf8")),
    );
    expect(lectores.map((a) => path.relative(SRC, a))).toEqual([
      path.join("config", "env.ts"),
    ]);
  });

  it("las Edge Functions solo alcanzan código que corre en Deno", () => {
    // Lo que importa una Edge Function desde src/, y todo lo que eso importa.
    const PERMITIDO = [/^@\//, /^decimal\.js$/, /^zod$/];
    const funciones = fileURLToPath(
      new URL("../supabase/functions", import.meta.url),
    );
    const pendientes = readdirSync(funciones)
      .map((f) => path.join(funciones, f, "index.ts"))
      .filter((a) => {
        try {
          readFileSync(a);
          return true;
        } catch {
          return false;
        }
      });
    const vistos = new Set<string>();
    const malos: string[] = [];
    while (pendientes.length) {
      const archivo = pendientes.pop()!;
      if (vistos.has(archivo)) continue;
      vistos.add(archivo);
      const enSrc = archivo.startsWith(SRC);
      for (const i of ts
        .preProcessFile(readFileSync(archivo, "utf8"), true, true)
        .importedFiles.map((f) => f.fileName)) {
        if (i.startsWith("@/")) {
          pendientes.push(path.join(SRC, `${i.slice(2)}.ts`));
        } else if (i.startsWith(".")) {
          const destino = path.resolve(path.dirname(archivo), i);
          pendientes.push(destino.endsWith(".ts") ? destino : `${destino}.ts`);
        } else if (enSrc && !PERMITIDO.some((p) => p.test(i))) {
          malos.push(`${path.relative(SRC, archivo)} → ${i}`);
        }
      }
    }
    expect(malos).toEqual([]);
  });
});
