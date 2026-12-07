import type { BrokerAdapter } from "@/domain/puertos/broker";

/** Brokers disponibles, por id. No conoce ningún broker en particular. */
export class RegistroBrokers {
  private readonly porId: ReadonlyMap<string, BrokerAdapter>;

  constructor(brokers: readonly BrokerAdapter[]) {
    const porId = new Map<string, BrokerAdapter>();
    for (const broker of brokers) {
      if (porId.has(broker.id)) {
        throw new Error(`Broker duplicado: ${broker.id}`);
      }
      porId.set(broker.id, broker);
    }
    this.porId = porId;
  }

  obtener(id: string): BrokerAdapter | undefined {
    return this.porId.get(id);
  }

  listar(): BrokerAdapter[] {
    return [...this.porId.values()];
  }
}
