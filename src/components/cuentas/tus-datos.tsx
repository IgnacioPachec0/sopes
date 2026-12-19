import { ChevronRight, Download } from "lucide-react";
import { BorrarMiCuenta } from "@/components/cuentas/borrar-mi-cuenta";

/**
 * Lo que el usuario puede hacer con sus datos. Va al pie de Cuentas, junto a
 * "Cerrar sesión", porque el prototipo no tiene pantalla de ajustes.
 */
export function TusDatos() {
  return (
    <section aria-labelledby="seccion-tus-datos" className="mt-8">
      <h2
        id="seccion-tus-datos"
        className="mb-3 font-heading text-lg font-extrabold"
      >
        Tus datos
      </h2>
      <ul className="divide-y divide-borde overflow-hidden rounded-card border border-borde bg-superficie">
        <li>
          {/* Un link común: el navegador baja el archivo sin JavaScript. */}
          <a
            href="/movimientos/exportar"
            download
            className="flex items-center gap-3 p-4 transition-colors hover:bg-superficie-elevada active:bg-superficie-elevada"
          >
            <span
              aria-hidden
              className="flex size-[33px] shrink-0 items-center justify-center rounded-full bg-superficie-elevada text-texto-secundario"
            >
              <Download className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">Descargar movimientos</span>
              <span className="block text-sm text-texto-terciario">
                Un CSV para Excel o Google Sheets
              </span>
            </span>
            <ChevronRight
              aria-hidden
              className="size-4 shrink-0 text-texto-terciario"
            />
          </a>
        </li>
        <li>
          <BorrarMiCuenta />
        </li>
      </ul>
    </section>
  );
}
