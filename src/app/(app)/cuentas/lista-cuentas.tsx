import { AgregarCuenta } from "@/components/cuentas/agregar-cuenta";
import { Archivadas } from "@/components/cuentas/archivadas";
import { FilaCuenta } from "@/components/cuentas/fila-cuenta";
import { SeccionCuentas } from "@/components/cuentas/seccion-cuentas";
import { TotalLiquido } from "@/components/cuentas/total-liquido";
import { EstadoVacio } from "@/components/estado-vacio";
import { crearContainer } from "@/infrastructure/container";
import { leerMoneda } from "../preferencias";

/** Lee las cuentas en cada pedido: los saldos tienen que estar al día. */
export async function ListaCuentas() {
  const { listarCuentas } = await crearContainer();
  const [{ liquidez, broker, archivadas, totalLiquido, mep }, moneda] =
    await Promise.all([listarCuentas(), leerMoneda()]);
  const sinCuentas = liquidez.length === 0 && broker.length === 0;

  return (
    <>
      {!sinCuentas && (
        <TotalLiquido
          total={totalLiquido}
          mep={mep}
          cantidad={liquidez.length}
          moneda={moneda}
        />
      )}
      <SeccionCuentas
        titulo="Cuentas"
        accion={<AgregarCuenta />}
        cuentas={liquidez}
        mep={mep}
      >
        {sinCuentas && (
          <EstadoVacio>
            Todavía no tenés cuentas. Sumá tu efectivo, tus bancos y tus
            billeteras para empezar a cargar gastos.
          </EstadoVacio>
        )}
      </SeccionCuentas>
      {broker.length > 0 && (
        <SeccionCuentas titulo="Brokers" cuentas={broker} mep={mep} />
      )}
      {archivadas.length > 0 && (
        <Archivadas cantidad={archivadas.length}>
          <ul className="flex flex-col gap-2">
            {archivadas.map((cuenta) => (
              <FilaCuenta key={cuenta.id} cuenta={cuenta} mep={mep} />
            ))}
          </ul>
        </Archivadas>
      )}
    </>
  );
}
