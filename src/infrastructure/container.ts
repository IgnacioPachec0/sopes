import { archivarCuenta } from "@/application/archivar-cuenta";
import { borrarCuenta } from "@/application/borrar-cuenta";
import { conectarBroker } from "@/application/conectar-broker";
import { calcularPatrimonio } from "@/application/calcular-patrimonio";
import { crearCuenta, crearCuentas } from "@/application/crear-cuenta";
import { editarCarga } from "@/application/editar-carga";
import { exportarMovimientos } from "@/application/exportar-movimientos";
import { pedirCodigo, verificarCodigo } from "@/application/ingreso";
import { prepararInversiones } from "@/application/preparar-inversiones";
import { listarCuentas } from "@/application/listar-cuentas";
import { listarMovimientos } from "@/application/listar-movimientos";
import { guardarPlantilla } from "@/application/plantillas";
import { prepararCarga } from "@/application/preparar-carga";
import { prepararInicio } from "@/application/preparar-inicio";
import { definirPresupuestos } from "@/application/presupuestos";
import { registrarCarga } from "@/application/registrar-carga";
import { registrarMovimiento } from "@/application/registrar-movimiento";
import { entorno } from "@/config/env";
import type { FabricaBroker } from "@/domain/puertos/broker";
import { fabricaPpi } from "@/infrastructure/brokers/ppi/ppi-adapter";
import { RegistroBrokers } from "@/infrastructure/brokers/registro";
import { logger } from "@/infrastructure/logger";
import { AutenticacionSupabase } from "@/infrastructure/supabase/autenticacion";
import {
  clienteAdmin,
  clienteDeSesion,
} from "@/infrastructure/supabase/clientes";
import { CarterasSupabase } from "@/infrastructure/supabase/carteras";
import { CategoriasSupabase } from "@/infrastructure/supabase/categorias";
import { ConexionesBrokerSupabase } from "@/infrastructure/supabase/conexiones-broker";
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
  // Primero la sesión: lee cookies, y así el entorno se lee por pedido y no
  // en el build (ver clienteDeSesion).
  const cliente = await clienteDeSesion();
  // Sumar un broker = su archivo nuevo + una línea acá. PPI solo si está
  // configurado.
  const { ppi } = entorno();
  const brokers = new RegistroBrokers<FabricaBroker>([
    ...(ppi
      ? [
          fabricaPpi({
            baseUrl: ppi.PPI_API_BASE_URL,
            authorizedClient: ppi.PPI_AUTHORIZED_CLIENT,
            clientKey: ppi.PPI_CLIENT_KEY,
          }),
        ]
      : []),
  ]);
  const cuentas = new CuentasSupabase(cliente);
  const movimientos = new MovimientosSupabase(cliente);
  const cotizaciones = new CotizacionesSupabase(cliente);
  const categorias = new CategoriasSupabase(cliente);
  const presupuestos = new PresupuestosSupabase(cliente);
  const plantillas = new PlantillasSupabase(cliente);
  const conexiones = new ConexionesBrokerSupabase(cliente);
  const carteras = new CarterasSupabase(cliente);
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
    brokers,
    conexionesBroker: () => conexiones.listar(),
    conectarBroker: conectarBroker({ brokers, conexiones }),
    desconectarBroker: (broker: string) => conexiones.desconectar(broker),
    pedirCodigo: pedirCodigo(ingreso),
    verificarCodigo: verificarCodigo(ingreso),
    cerrarSesion: () => autenticacion.cerrarSesion(),
    borrarCuenta: borrarCuenta({ autenticacion }),
    crearCuenta: crearCuenta({ cuentas, generarId }),
    crearCuentas: crearCuentas({ cuentas, generarId }),
    archivarCuenta: archivarCuenta({ cuentas }),
    listarCuentas: listarCuentas({ cuentas, cotizaciones }),
    tieneCuentas: async () => (await cuentas.listar()).length > 0,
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
    exportarMovimientos: exportarMovimientos({
      movimientos,
      cuentas,
      categorias,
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
      carteras,
    }),
    prepararInversiones: prepararInversiones({
      conexiones,
      carteras,
      cotizaciones,
    }),
    definirPresupuestos: definirPresupuestos({ presupuestos }),
    calcularPatrimonio: calcularPatrimonio({ cuentas, cotizaciones }),
    ultimaMep: () => cotizaciones.ultimaMep(),
  };
}
