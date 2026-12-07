import { describe, expect, it } from "vitest";
import { RegistroBrokers } from "@/infrastructure/brokers/registro";
import { BrokerEnMemoria } from "../../../tests/broker-en-memoria";
import { contratoBroker } from "../../../tests/contrato-broker";

const RANGO = { desde: "2026-12-01", hasta: "2026-12-31" };

contratoBroker("en memoria", () => new BrokerEnMemoria(), RANGO);

describe.todo("contrato BrokerAdapter: PPI");

describe("RegistroBrokers", () => {
  it("encuentra un broker por id", () => {
    const broker = new BrokerEnMemoria();
    const registro = new RegistroBrokers([broker]);
    expect(registro.obtener("en-memoria")).toBe(broker);
    expect(registro.obtener("otro")).toBeUndefined();
  });

  it("rechaza ids duplicados", () => {
    expect(
      () => new RegistroBrokers([new BrokerEnMemoria(), new BrokerEnMemoria()]),
    ).toThrow("Broker duplicado");
  });
});
