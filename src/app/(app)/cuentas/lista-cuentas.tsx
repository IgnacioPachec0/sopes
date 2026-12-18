import { GrupoCuentas } from "@/components/cuentas/grupo-cuentas";
import { EstadoVacio } from "@/components/estado-vacio";
import { crearContainer } from "@/infrastructure/container";

/** Lee las cuentas en cada pedido: los saldos tienen que estar al día. */
export async function ListaCuentas() {
  const { listarCuentas } = await crearContainer();
  const { liquidez, broker } = await listarCuentas();

  if (liquidez.length === 0 && broker.length === 0) {
    return (
      <EstadoVacio>
        Todavía no tenés cuentas. Sumá tu efectivo, tus bancos y tus billeteras
        para empezar a cargar gastos.
      </EstadoVacio>
    );
  }
  return (
    <>
      <GrupoCuentas titulo="Liquidez diaria" cuentas={liquidez} />
      <GrupoCuentas titulo="Broker" cuentas={broker} />
    </>
  );
}
