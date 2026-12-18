/** Brokers disponibles, por id. No conoce ningún broker en particular. */
export class RegistroBrokers<T extends { readonly id: string }> {
  private readonly porId: ReadonlyMap<string, T>;

  constructor(brokers: readonly T[]) {
    const porId = new Map<string, T>();
    for (const broker of brokers) {
      if (porId.has(broker.id)) {
        throw new Error(`Broker duplicado: ${broker.id}`);
      }
      porId.set(broker.id, broker);
    }
    this.porId = porId;
  }

  obtener(id: string): T | undefined {
    return this.porId.get(id);
  }

  listar(): T[] {
    return [...this.porId.values()];
  }
}
