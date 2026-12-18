import Decimal from "decimal.js";
import type { Categoria } from "@/domain/categoria";
import type { Cuenta } from "@/domain/cuenta";
import type { Movimiento } from "@/domain/movimiento";
import type { Plantilla } from "@/domain/plantilla";
import type { Presupuesto } from "@/domain/presupuesto";
import type { RangoFechas } from "@/domain/puertos/broker";
import {
  CotizacionNoDisponible,
  type ProveedorCotizaciones,
} from "@/domain/puertos/cotizaciones";
import {
  NombreRepetido,
  type RepositorioPlantillas,
} from "@/domain/puertos/repositorios";
import type {
  LectorCategorias,
  RepositorioPresupuestos,
  RepositorioCuentas,
  RepositorioMovimientos,
} from "@/domain/puertos/repositorios";

export class CuentasEnMemoria implements RepositorioCuentas {
  constructor(private cuentas: Cuenta[] = []) {}

  async listar() {
    return [...this.cuentas];
  }

  async crear(cuenta: Cuenta) {
    this.cuentas.push(cuenta);
  }

  async archivar(id: string, archivada: boolean) {
    this.cuentas = this.cuentas.map((c) => {
      if (c.id !== id) return c;
      const copia = { ...c };
      delete copia.archivada;
      return archivada ? { ...copia, archivada: true } : copia;
    });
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

  async buscar(id: string) {
    return this.porId.get(id);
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

export class PresupuestosEnMemoria implements RepositorioPresupuestos {
  constructor(private presupuestos: Presupuesto[] = []) {}

  async listarHasta(mes: string) {
    return this.presupuestos.filter((p) => p.mes <= mes);
  }

  async fijar(presupuesto: Presupuesto) {
    this.presupuestos = [
      ...this.presupuestos.filter(
        (p) =>
          p.categoriaId !== presupuesto.categoriaId ||
          p.mes !== presupuesto.mes,
      ),
      presupuesto,
    ];
  }

  async quitar(categoriaId: string) {
    this.presupuestos = this.presupuestos.filter(
      (p) => p.categoriaId !== categoriaId,
    );
  }
}

export class PlantillasEnMemoria implements RepositorioPlantillas {
  constructor(private plantillas: Plantilla[] = []) {}

  async listar() {
    return [...this.plantillas].sort((a, b) =>
      a.nombre.localeCompare(b.nombre),
    );
  }

  async crear(plantilla: Plantilla) {
    if (this.plantillas.some((p) => p.nombre === plantilla.nombre)) {
      throw new NombreRepetido();
    }
    this.plantillas.push(plantilla);
  }

  async borrar(id: string) {
    this.plantillas = this.plantillas.filter((p) => p.id !== id);
  }
}
