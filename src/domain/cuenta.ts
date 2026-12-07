import type { Dinero } from "@/domain/dinero";

export interface Cuenta {
  id: string;
  nombre: string;
  saldo: Dinero;
}
