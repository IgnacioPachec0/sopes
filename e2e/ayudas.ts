import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

const admin = () =>
  createClient(process.env.E2E_SUPABASE_URL!, process.env.E2E_SECRET_KEY!, {
    auth: { persistSession: false },
  });

/** Deja un usuario nuevo con ese email: sin cuentas ni movimientos. */
export async function usuarioNuevo(email: string) {
  const { auth } = admin();
  const { data } = await auth.admin.listUsers();
  for (const u of data.users.filter((u) => u.email === email)) {
    await auth.admin.deleteUser(u.id);
  }
  const { error } = await auth.admin.createUser({ email, email_confirm: true });
  if (error) throw error;
}

/** El código que mandó Supabase, leído del buzón local (Mailpit). */
async function ultimoCodigo(email: string): Promise<string> {
  const base = process.env.E2E_MAILPIT_URL!;
  for (let intento = 0; intento < 20; intento++) {
    const busqueda = await fetch(
      `${base}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}&limit=1`,
    ).then((r) => r.json());
    const id = busqueda.messages?.[0]?.ID;
    if (id) {
      const mail = await fetch(`${base}/api/v1/message/${id}`).then((r) =>
        r.json(),
      );
      const codigo = /\b(\d{6})\b/.exec(mail.Text ?? mail.HTML)?.[1];
      if (codigo) return codigo;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("No llegó el código al buzón local");
}

async function vaciarBuzon() {
  await fetch(`${process.env.E2E_MAILPIT_URL}/api/v1/messages`, {
    method: "DELETE",
  });
}

/** Entra como lo haría una persona: email, código del mail, Entrar. */
export async function entrar(page: Page, email: string) {
  await vaciarBuzon();
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Mandame el código" }).click();
  await page.getByLabel("Código").fill(await ultimoCodigo(email));
  await page.getByRole("button", { name: "Entrar" }).click();
}

/** Sin problemas de accesibilidad WCAG 2.1 A y AA que axe pueda detectar. */
export async function sinProblemasDeAccesibilidad(page: Page) {
  // El título llega con la metadata, que se manda en streaming.
  await expect(page).toHaveTitle(/Sopes/);
  // A mitad de una entrada con fundido, el texto todavía está transparente
  // y axe lo mide como falta de contraste.
  // Las infinitas (los esqueletos que laten) no cuentan.
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (a) =>
          a.playState !== "running" ||
          a.effect?.getTiming().iterations === Infinity,
      ),
  );
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const resumen = violations.map((v) => ({
    regla: v.id,
    impacto: v.impact,
    donde: v.nodes.map((n) => n.target.join(" ")).slice(0, 3),
  }));
  expect(resumen).toEqual([]);
}
