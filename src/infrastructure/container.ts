import type { BrokerAdapter } from "@/domain/puertos/broker";
import { RegistroBrokers } from "@/infrastructure/brokers/registro";
import { logger } from "@/infrastructure/logger";

/**
 * Composition root: el único lugar donde se eligen implementaciones concretas
 * y se inyectan en los casos de uso. Solo del lado del servidor.
 */
export function crearContainer() {
  // Sumar un broker = su archivo nuevo + una línea acá.
  // TODO: PpiAdapter, cuando pase contratoBroker.
  const brokers: BrokerAdapter[] = [];

  // TODO: repositorios de Supabase y proveedor de cotizaciones, y con ellos los
  // casos de uso de src/application.
  return { logger, brokers: new RegistroBrokers(brokers) };
}
