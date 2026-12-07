export function EstadoVacio({ children }: { children: string }) {
  return (
    <p className="rounded-card border border-borde bg-superficie p-5 text-texto-secundario">
      {children}
    </p>
  );
}
