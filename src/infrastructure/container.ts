import { archivarCuenta } from "@/application/archivar-cuenta";
import { calcularPatrimonio } from "@/application/calcular-patrimonio";
import { crearCuenta } from "@/application/crear-cuenta";
import { editarCarga } from "@/application/editar-carga";
import { pedirCodigo, verificarCodigo } from "@/application/ingreso";
import { listarCuentas } from "@/application/listar-cuentas";
import { listarMovimientos } from "@/application/listar-movimientos";
import { guardarPlantilla } from "@/application/plantillas";
import { prepararCarga } from "@/application/preparar-carga";
import { prepararInicio } from "@/application/preparar-inicio";
import { definirPresupuestos } from "@/application/presupuestos";
import { registrarCarga } from "@/application/registrar-carga";
import { registrarMovimiento } from "@/application/registrar-movimiento";
import { entorno } from "@/config/env";
import type { BrokerAdapter } from "@/domain/puertos/broker";
import { RegistroBrokers } from "@/infrastructure/brokers/registro";
import { logger } from "@/infrastructure/logger";
import { AutenticacionSupabase } from "@/infrastructure/supabase/autenticacion";
import {
  clienteAdmin,
  clienteDeSesion,
} from "@/infrastructure/supabase/clientes";
import { CategoriasSupabase } from "@/infrastructure/supabase/categorias";
import { CotizacionesSupabase } from "@/infrastructure/supabase/cotizaciones";
import { CuentasSupabase } from "@/infrastructure/supabase/cuentas";
import { MovimientosSupabase } from "@/infrastructure/supabase/movimientos";
import { PlantillasSupabase } from "@/infrastructure/supabase/plantillas";
import { PresupuestosSupabase } from "@/infrastructure/supabase/presupuestos";

const generarId = () => crypto.randomUUID();

/**
 * Composition root: el único lugar donde se eligen implementaciones concretas
 * y se inyectan en los casos de uso. Solo del lado del servidor, y uno por
 * pedido: lleva la sesión del usuario.
 */
export async function crearContainer() {
  // Sumar un broker = su archivo nuevo + una línea acá.
  // TODO: PpiAdapter, cuando pase contratoBroker.
  const brokers: BrokerAdapter[] = [];

  const cliente = await clienteDeSesion();
  const cuentas = new CuentasSupabase(cliente);
  const movimientos = new MovimientosSupabase(cliente);
  const cotizaciones = new CotizacionesSupabase(cliente);
  const categorias = new CategoriasSupabase(cliente);
  const presupuestos = new PresupuestosSupabase(cliente);
  const plantillas = new PlantillasSupabase(cliente);
  const autenticacion = new AutenticacionSupabase(cliente, clienteAdmin());
  const registrar = registrarMovimiento({
    movimientos,
    cotizaciones,
    generarId,
  });
  const ingreso = {
    autenticacion,
    emailsPermitidos: entorno().EMAILS_PERMITIDOS,
  };

  return {
    logger,
    brokers: new RegistroBrokers(brokers),
    pedirCodigo: pedirCodigo(ingreso),
    verificarCodigo: verificarCodigo(ingreso),
    cerrarSesion: () => autenticacion.cerrarSesion(),
    crearCuenta: crearCuenta({ cuentas, generarId }),
    archivarCuenta: archivarCuenta({ cuentas }),
    listarCuentas: listarCuentas({ cuentas, cotizaciones }),
    registrarMovimiento: registrar,
    registrarCarga: registrarCarga({
      cuentas,
      registrarMovimiento: registrar,
    }),
    listarMovimientos: listarMovimientos({
      movimientos,
      cuentas,
      categorias,
      cotizaciones,
    }),
    editarCarga: editarCarga({ cuentas, movimientos, cotizaciones }),
    borrarMovimiento: (id: string) => movimientos.borrar(id),
    prepararCarga: prepararCarga({
      cuentas,
      categorias,
      plantillas,
      cotizaciones,
    }),
    guardarPlantilla: guardarPlantilla({ plantillas, cuentas, generarId }),
    borrarPlantilla: (id: string) => plantillas.borrar(id),
    prepararInicio: prepararInicio({
      cuentas,
      categorias,
      movimientos,
      presupuestos,
      cotizaciones,
    }),
    definirPresupuestos: definirPresupuestos({ presupuestos }),
    calcularPatrimonio: calcularPatrimonio({ cuentas, cotizaciones }),
    ultimaMep: () => cotizaciones.ultimaMep(),
  };
}
