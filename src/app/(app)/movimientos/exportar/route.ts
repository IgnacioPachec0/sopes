import { fechaEnArgentina } from "@/domain/fecha";
import { crearContainer } from "@/infrastructure/container";

/**
 * Descarga todos los movimientos del usuario como CSV. Es un GET y no una
 * Server Action porque un link común (<a download>) ya baja el archivo, sin
 * JavaScript. El proxy manda al login a quien no tenga sesión, y RLS limita
 * los datos a los propios.
 */
export async function GET() {
  const { exportarMovimientos, logger } = await crearContainer();
  try {
    const { nombreArchivo, contenido } = await exportarMovimientos(
      fechaEnArgentina(new Date()),
    );
    return new Response(contenido, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${nombreArchivo}"`,
        // Son datos personales: que ningún cache intermedio los guarde.
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    logger.error("exportar_movimientos_fallo", { error });
    return new Response("No pudimos armar el archivo. Probá de nuevo.", {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
