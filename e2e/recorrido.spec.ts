import { expect, test } from "@playwright/test";
import { entrar, sinProblemasDeAccesibilidad, usuarioNuevo } from "./ayudas";

const EMAIL = "e2e@sopes.test";

test("el login es accesible", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByLabel("Email")).toBeVisible();
  await sinProblemasDeAccesibilidad(page);
});

test("sin sesión, la app manda al login", async ({ page }) => {
  await page.goto("/movimientos");
  await expect(page).toHaveURL(/\/login/);
});

/**
 * El recorrido de una persona nueva: entra, arma sus cuentas, carga un gasto
 * con señal y otro sin señal, y al final borra su cuenta.
 */
test("de la bienvenida a borrar la cuenta", async ({ page, context }) => {
  await usuarioNuevo(EMAIL);

  await test.step("entra con el código del mail", async () => {
    await entrar(page, EMAIL);
    await expect(page).toHaveURL(/\/bienvenida/);
    await sinProblemasDeAccesibilidad(page);
  });

  await test.step("arma su primera cuenta en la bienvenida", async () => {
    await page.getByRole("link", { name: "Empezar" }).click();
    await expect(
      page.getByRole("heading", { name: "¿Dónde tenés tu plata?" }),
    ).toBeVisible();
    await sinProblemasDeAccesibilidad(page);
    await page.getByLabel("Saldo de Efectivo en ARS").fill("10000");
    await page.getByRole("button", { name: "Crear 1 cuenta" }).click();
    // Sin PPI configurado, la bienvenida termina en el paso 2.
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByText("Patrimonio neto")).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
    await sinProblemasDeAccesibilidad(page);
  });

  const cargarGasto = async (monto: string) => {
    await page.getByRole("button", { name: "Agregar movimiento" }).click();
    const sheet = page.getByRole("dialog", { name: "Nuevo movimiento" });
    await expect(
      sheet.getByRole("button", { name: "Guardar gasto" }),
    ).toHaveAccessibleDescription("Escribí el monto");
    await page.keyboard.type(monto);
    await sheet
      .getByRole("group", { name: "Categoría" })
      .locator("label")
      .first()
      .click();
    await sheet.getByRole("button", { name: "Guardar gasto" }).click();
  };

  await test.step("carga un gasto", async () => {
    await cargarGasto("1500");
    await expect(page.getByText("Listo, gasto guardado")).toBeVisible();
  });

  await test.step("carga otro sin señal y se manda al volver", async () => {
    await context.setOffline(true);
    await cargarGasto("250");
    await expect(
      page.getByText("Sin señal: quedó en el celular y se manda al volver"),
    ).toBeVisible();
    await context.setOffline(false);
    await expect(
      page.getByText("Listo, se mandó lo que cargaste sin señal"),
    ).toBeVisible();
  });

  await test.step("ve los dos en Movimientos", async () => {
    await page.goto("/movimientos");
    await expect(page.getByText(/1\.500/).first()).toBeVisible();
    await expect(page.getByText(/\b250\b/).first()).toBeVisible();
    await sinProblemasDeAccesibilidad(page);
  });

  await test.step("borra su cuenta y vuelve al login", async () => {
    await page.goto("/cuentas");
    await sinProblemasDeAccesibilidad(page);
    await page.getByRole("button", { name: /Borrar mi cuenta/ }).click();
    await page.getByLabel(/BORRAR/).fill("BORRAR");
    await page.getByRole("button", { name: "Borrar todo" }).click();
    await expect(page).toHaveURL(/\/login/);
  });
});
