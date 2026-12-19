import Decimal from "decimal.js";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, expect, it } from "vitest";
import { dinero } from "@/domain/dinero";
import { NombreRepetido } from "@/domain/puertos/repositorios";
import type { Movimiento } from "@/domain/movimiento";
import { CarterasSupabase } from "@/infrastructure/supabase/carteras";
import { CategoriasSupabase } from "@/infrastructure/supabase/categorias";
import { AutenticacionSupabase } from "@/infrastructure/supabase/autenticacion";
import { ConexionesBrokerSupabase } from "@/infrastructure/supabase/conexiones-broker";
import { CotizacionesSupabase } from "@/infrastructure/supabase/cotizaciones";
import { CuentasSupabase } from "@/infrastructure/supabase/cuentas";
import { MovimientosSupabase } from "@/infrastructure/supabase/movimientos";
import { PlantillasSupabase } from "@/infrastructure/supabase/plantillas";
import { PresupuestosSupabase } from "@/infrastructure/supabase/presupuestos";
import { SyncBrokersSupabase } from "@/infrastructure/supabase/sync-brokers";

const { API_URL, PUBLISHABLE_KEY, SECRET_KEY } = process.env as Record<
  string,
  string
>;
const cliente = (clave: string) =>
  createClient(API_URL!, clave, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

const admin = cliente(SECRET_KEY!);
const usuarios: string[] = [];

/** Crea un usuario y entra con un código real, sin pasar por el mail. */
async function entrar(): Promise<SupabaseClient> {
  const email = `${crypto.randomUUID()}@example.test`;
  const alta = await admin.auth.admin.createUser({
    email,
    email_confirm: true,
  });
  if (alta.error) throw alta.error;
  usuarios.push(alta.data.user.id);

  const link = await admin.auth.admin.generateLink({
    type: "magiclink",
    email,
  });
  if (link.error) throw link.error;
  const sesion = cliente(PUBLISHABLE_KEY!);
  const auth = new AutenticacionSupabase(sesion, admin);
  expect(await auth.verificarCodigo(email, "00000000")).toBe(false);
  expect(
    await auth.verificarCodigo(email, link.data.properties.email_otp),
  ).toBe(true);
  return sesion;
}

let ana: SupabaseClient;
let beto: SupabaseClient;

beforeAll(async () => {
  ana = await entrar();
  beto = await entrar();
});

afterAll(async () => {
  for (const id of usuarios) await admin.auth.admin.deleteUser(id);
});

const RANGO = { desde: "2026-12-01", hasta: "2026-12-31" };

it("guarda y lee cuentas y movimientos sin perder precisión", async () => {
  const cuentas = new CuentasSupabase(ana);
  const movimientos = new MovimientosSupabase(ana);
  const [pesos, dolares] = [crypto.randomUUID(), crypto.randomUUID()];
  const grande = "1234567890123456.78";
  await cuentas.crear({
    id: pesos,
    nombre: "Pesos",
    tipo: "banco",
    saldo: dinero(grande, "ARS"),
  });
  await cuentas.crear({
    id: dolares,
    nombre: "Dólares",
    tipo: "efectivo",
    saldo: dinero(0, "USD"),
  });

  const gasto: Movimiento = {
    id: crypto.randomUUID(),
    tipo: "gasto",
    cuentaId: pesos,
    dinero: dinero("0.78", "ARS"),
    fecha: "2026-12-08",
    nota: "Café",
    cotizacionMep: dinero("1662.9001", "ARS").monto,
  };
  const transferencia: Movimiento = {
    id: crypto.randomUUID(),
    tipo: "transferencia",
    cuentaId: pesos,
    dinero: dinero("456", "ARS"),
    cuentaDestinoId: dolares,
    dineroDestino: dinero("0.27", "USD"),
    fecha: "2026-12-07",
    nota: "",
  };
  await movimientos.guardar(gasto);
  await movimientos.guardar(gasto); // reintento: no duplica
  await movimientos.guardar(transferencia);

  expect(await movimientos.listar(RANGO)).toEqual([
    { ...gasto, categoriaId: undefined },
    { ...transferencia, cotizacionMep: undefined },
  ]);
  const saldos = (await cuentas.listar()).map(({ nombre, saldo }) => [
    nombre,
    saldo.monto.toFixed(2),
  ]);
  expect(saldos).toEqual([
    ["Dólares", "0.27"],
    ["Pesos", "1234567890123000.00"],
  ]);

  expect(await new CuentasSupabase(beto).listar()).toEqual([]);
  expect(await new MovimientosSupabase(beto).listar(RANGO)).toEqual([]);
  // Beto no puede pisar un movimiento de Ana aunque conozca su id.
  await expect(
    new MovimientosSupabase(beto).guardar({ ...gasto, nota: "robado" }),
  ).rejects.toThrow();

  // Deshacer: Beto no puede borrar lo de Ana; Ana sí.
  await new MovimientosSupabase(beto).borrar(gasto.id);
  expect(await movimientos.listar(RANGO)).toHaveLength(2);
  expect(await movimientos.buscar(gasto.id)).toEqual(gasto);
  expect(await new MovimientosSupabase(beto).buscar(gasto.id)).toBeUndefined();
  await movimientos.borrar(gasto.id);
  await movimientos.borrar(gasto.id); // otra vez: no falla
  expect(await movimientos.buscar(gasto.id)).toBeUndefined();
  expect(await movimientos.listar(RANGO)).toEqual([
    { ...transferencia, cotizacionMep: undefined },
  ]);
});

it("archiva y desarchiva una cuenta sin perder su saldo", async () => {
  const cuentas = new CuentasSupabase(ana);
  const id = crypto.randomUUID();
  await cuentas.crear({
    id,
    nombre: "Para archivar",
    tipo: "billetera",
    saldo: dinero(0, "ARS"),
  });
  const buscar = async () => (await cuentas.listar()).find((c) => c.id === id);
  await cuentas.archivar(id, true);
  expect((await buscar())?.archivada).toBe(true);
  await cuentas.archivar(id, false);
  expect(await buscar()).toEqual({
    id,
    nombre: "Para archivar",
    tipo: "billetera",
    saldo: dinero("0", "ARS"),
  });
});

it("cada usuario lee solo sus categorías, ordenadas", async () => {
  const deAna = await new CategoriasSupabase(ana).listar();
  const deBeto = await new CategoriasSupabase(beto).listar();
  expect(deAna.map((c) => c.nombre)).toEqual([
    "Auto",
    "Delivery",
    "Otros",
    "Salidas",
    "Salud",
    "Servicios",
    "Sueldo",
    "Supermercado",
    "Suscripciones",
  ]);
  const idsDeAna = new Set(deAna.map((c) => c.id));
  expect(deBeto.some((c) => idsDeAna.has(c.id))).toBe(false);
});

it("fija, reemplaza y quita presupuestos, cada uno los suyos", async () => {
  const [super_, delivery] = await new CategoriasSupabase(ana).listar();
  const deAna = new PresupuestosSupabase(ana);
  const tope = (categoriaId: string, mes: string, monto: string) => ({
    categoriaId,
    mes,
    montoUsd: new Decimal(monto),
  });

  await deAna.fijar(tope(super_!.id, "2026-11", "300"));
  await deAna.fijar(tope(super_!.id, "2026-12", "400.5"));
  await deAna.fijar(tope(super_!.id, "2026-12", "410.25")); // reemplaza
  await deAna.fijar(tope(delivery!.id, "2027-01", "80"));

  const hastaDiciembre = await deAna.listarHasta("2026-12");
  expect(
    hastaDiciembre.map((p) => `${p.mes} ${p.montoUsd.toString()}`).sort(),
  ).toEqual(["2026-11 300", "2026-12 410.25"]);

  // Beto no los ve ni puede ponerle un tope a una categoría de Ana.
  const deBeto = new PresupuestosSupabase(beto);
  expect(await deBeto.listarHasta("2027-12")).toEqual([]);
  await expect(
    deBeto.fijar(tope(super_!.id, "2026-12", "1")),
  ).rejects.toThrow();

  await deAna.quitar(super_!.id);
  await deAna.quitar(super_!.id); // otra vez: no falla
  expect(await deAna.listarHasta("2027-12")).toEqual([
    tope(delivery!.id, "2027-01", "80"),
  ]);
});

it("guarda, lista y borra plantillas, y no repite nombres", async () => {
  const [categoria] = await new CategoriasSupabase(ana).listar();
  const cuentaId = crypto.randomUUID();
  await new CuentasSupabase(ana).crear({
    id: cuentaId,
    nombre: "Para atajos",
    tipo: "efectivo",
    saldo: dinero(0, "ARS"),
  });
  const deAna = new PlantillasSupabase(ana);
  const cafe = {
    id: crypto.randomUUID(),
    nombre: "Café",
    tipo: "gasto" as const,
    cuentaId,
    moneda: "ARS" as const,
    categoriaId: categoria!.id,
    montoSugerido: new Decimal("3500.5"),
  };
  await deAna.crear(cafe);
  await expect(
    deAna.crear({ ...cafe, id: crypto.randomUUID() }),
  ).rejects.toBeInstanceOf(NombreRepetido);
  expect(await deAna.listar()).toEqual([cafe]);
  expect(await new PlantillasSupabase(beto).listar()).toEqual([]);

  await deAna.borrar(cafe.id);
  await deAna.borrar(cafe.id); // otra vez: no falla
  expect(await deAna.listar()).toEqual([]);
});

it("lee la última cotización MEP", async () => {
  const fila = (venta: string, fecha: Date) => ({
    tipo: "mep",
    compra: "1",
    venta,
    fuente: crypto.randomUUID(),
    fecha_hora: fecha.toISOString(),
  });
  const ahora = Date.now();
  await admin
    .from("cotizaciones")
    .insert([
      fila("1700.1234", new Date(ahora)),
      fila("1600", new Date(ahora - 60_000)),
    ])
    .throwOnError();
  const mep = await new CotizacionesSupabase(ana).obtenerMep();
  expect(mep.toString()).toBe("1700.1234");
});

it("guarda las claves de un broker sin poder volver a leerlas", async () => {
  const conexiones = new ConexionesBrokerSupabase(ana);
  await conexiones.guardar("ppi", { apiKey: "a", apiSecret: "b" });
  await conexiones.guardar("ppi", { apiKey: "c", apiSecret: "d" });
  expect(await conexiones.listar()).toEqual([
    { broker: "ppi", estado: "activa", conectadaEn: expect.any(String) },
  ]);
  expect(await new ConexionesBrokerSupabase(beto).listar()).toEqual([]);

  // Ni la tabla ni Vault devuelven la clave a la sesión.
  const referencia = await ana.from("credenciales_broker").select("secreto_id");
  expect(referencia.error?.code).toBe("42501");
  const vault = await ana.schema("vault").from("decrypted_secrets").select();
  expect(vault.data ?? []).toEqual([]);

  await conexiones.desconectar("ppi");
  expect(await conexiones.listar()).toEqual([]);
});

it("el worker lee las claves, guarda la foto sin duplicar y marca las rechazadas", async () => {
  await new ConexionesBrokerSupabase(beto).guardar("ppi", { apiKey: "k" });
  const sync = new SyncBrokersSupabase({
    supabaseUrl: API_URL!,
    serviceRoleKey: SECRET_KEY!,
  });
  const propia = (await sync.conexionesActivas()).find(
    (c) => c.credenciales.apiKey === "k",
  );
  expect(propia?.broker).toBe("ppi");
  const usuario = propia!.usuarioId;

  const foto = {
    saldos: [{ dinero: dinero("1500.25", "ARS"), plazoDias: 0 }],
    posiciones: [
      {
        ticker: "GGAL",
        descripcion: "Galicia",
        cantidad: new Decimal("320"),
        precio: dinero("7500.123456", "ARS"),
        valuacion: dinero("2400039.5", "ARS"),
      },
    ],
    movimientos: [
      {
        idExterno: "m1",
        fecha: "2026-12-02",
        tipo: "compra" as const,
        descripcion: "Compra GGAL",
        ticker: "GGAL",
        cantidad: new Decimal(32),
        monto: new Decimal("-240000"),
        moneda: "ARS" as const,
      },
    ],
  };
  await sync.guardar(usuario, "ppi", foto);
  await sync.guardar(usuario, "ppi", foto);

  const posiciones = await beto
    .from("posiciones_broker")
    .select("ticker, precio::text")
    .throwOnError();
  expect(posiciones.data).toEqual([
    { ticker: "GGAL", precio: "7500.12345600" },
  ]);
  const movimientos = await beto
    .from("movimientos_broker")
    .select("id_externo")
    .throwOnError();
  expect(movimientos.data).toHaveLength(1);
  const corridas = await beto
    .from("sync_runs")
    .select("resultado, movimientos")
    .order("id")
    .throwOnError();
  expect(corridas.data).toEqual([
    { resultado: "ok", movimientos: 1 },
    { resultado: "ok", movimientos: 0 },
  ]);
  expect((await ana.from("posiciones_broker").select()).data).toEqual([]);

  const [cartera] = await new CarterasSupabase(beto).listar();
  expect(cartera?.posiciones[0]?.precio).toEqual(dinero("7500.123456", "ARS"));
  expect(cartera?.saldos).toEqual([
    { dinero: dinero("1500.25", "ARS"), plazoDias: 0 },
  ]);
  expect(cartera?.actualizadaEn).toEqual(expect.any(String));
  expect(await new CarterasSupabase(ana).listar()).toEqual([]);
  const [fotoDelDia] = await new CarterasSupabase(beto).fotos("2000-01-01");
  expect(fotoDelDia?.broker).toBe("ppi");
  expect(fotoDelDia?.montos.length).toBeGreaterThan(0);
  expect(await new CarterasSupabase(ana).fotos("2000-01-01")).toEqual([]);

  // La sesión de un usuario no puede pedir las claves de todos.
  const ajenas = await ana.rpc("credenciales_para_sincronizar");
  expect(ajenas.error?.code).toBe("42501");

  await sync.registrarFallo(usuario, "ppi", {
    rechazada: true,
    error: "credenciales_rechazadas",
  });
  expect(await new ConexionesBrokerSupabase(beto).listar()).toEqual([
    { broker: "ppi", estado: "rechazada", conectadaEn: expect.any(String) },
  ]);
  expect(
    (await sync.conexionesActivas()).some((c) => c.usuarioId === usuario),
  ).toBe(false);
});

it("el registro público está cerrado", async () => {
  const anonimo = cliente(PUBLISHABLE_KEY!);
  const email = `${crypto.randomUUID()}@example.test`;
  const otp = await anonimo.auth.signInWithOtp({ email });
  expect(otp.error).not.toBeNull();
  const alta = await anonimo.auth.signUp({ email, password: "una-clave-1" });
  expect(alta.error?.code).toBe("signup_disabled");
});

it("borrar la cuenta se lleva el usuario y cierra su sesión, sin tocar a otro", async () => {
  const carla = await entrar();
  const { data } = await carla.auth.getUser();
  const id = data.user!.id;
  await new CuentasSupabase(carla).crear({
    id: crypto.randomUUID(),
    nombre: "Caja",
    tipo: "efectivo",
    saldo: dinero(10, "ARS"),
  });
  const deAna = (await new CuentasSupabase(ana).listar()).length;

  await new AutenticacionSupabase(carla, admin).borrarCuenta();

  const usuario = await admin.auth.admin.getUserById(id);
  expect(usuario.error?.status).toBe(404);
  // Que no quede ninguna fila suya lo prueba supabase/tests/borrar_usuario.test.sql.
  expect((await carla.auth.getSession()).data.session).toBeNull();
  expect(await new CuentasSupabase(ana).listar()).toHaveLength(deAna);
});
