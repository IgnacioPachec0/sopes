import Decimal from "decimal.js";
import type { Categoria } from "@/domain/categoria";
import type { Cuenta } from "@/domain/cuenta";
import type { Movimiento } from "@/domain/movimiento";
import type { RangoFechas } from "@/domain/puertos/broker";
import {
  CotizacionNoDisponible,
  type ProveedorCotizaciones,
} from "@/domain/puertos/cotizaciones";
import type {
  LectorCategorias,
  RepositorioCuentas,
  RepositorioMovimientos,
} from "@/domain/puertos/repositorios";

export class CuentasEnMemoria implements RepositorioCuentas {
  constructor(private readonly cuentas: Cuenta[] = []) {}

  async listar() {
    return [...this.cuentas];
  }

  async crear(cuenta: Cuenta) {
    this.cuentas.push(cuenta);
  }
}

export class CategoriasEnMemoria implements LectorCategorias {
  constructor(private readonly categorias: Categoria[] = []) {}

  async listar() {
    return [...this.categorias];
  }
}

export class MovimientosEnMemoria implements RepositorioMovimientos {
  private readonly porId = new Map<string, Movimiento>();

  async guardar(movimiento: Movimiento) {
    this.porId.set(movimiento.id, movimiento);
  }

  async borrar(id: string) {
    this.porId.delete(id);
  }

  async listar({ desde, hasta }: RangoFechas) {
    return [...this.porId.values()]
      .filter(({ fecha }) => fecha >= desde && fecha <= hasta)
      .sort((a, b) => b.fecha.localeCompare(a.fecha));
  }
}

export class CotizacionesEnMemoria implements ProveedorCotizaciones {
  constructor(private readonly mep?: string) {}

  async obtenerMep() {
    if (this.mep === undefined) throw new CotizacionNoDisponible();
    return new Decimal(this.mep);
  }
}
