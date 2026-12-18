import { describe, expect, it } from "vitest";
import { haceCuanto } from "@/components/formato";

describe("haceCuanto", () => {
  const ahora = Date.parse("2026-12-18T15:00:00Z");
  it.each([
    ["2026-12-18T14:59:40Z", "recién"],
    ["2026-12-18T14:56:00Z", "hace 4 min"],
    ["2026-12-18T13:00:00Z", "hace 2 h"],
    ["2026-12-17T14:00:00Z", "hace 1 día"],
    ["2026-12-15T15:00:00Z", "hace 3 días"],
  ])("%s es %s", (instante, texto) => {
    expect(haceCuanto(instante, ahora)).toBe(texto);
  });
});
