import { Faixa, Marca } from "./ui";

export function Capa({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col bg-marinho-900 md:items-center md:justify-center md:p-6">
      <div className="w-full md:max-w-md md:overflow-hidden md:rounded-2xl">
        <div className="px-6 pt-[max(2.5rem,env(safe-area-inset-top))] pb-7 text-white">
          <div className="flex items-center gap-3">
            <Marca tamanho={46} />
            <p className="font-titulo text-4xl leading-none font-bold tracking-wide">ATITUDE<br />SEGURA</p>
          </div>
          <p className="mt-4 text-marinho-100">Identificar riscos. Reconhecer atitudes. Proteger vidas.</p>
        </div>
        <Faixa />
        <section className="bg-white px-6 pt-7 pb-10 max-md:min-h-[60dvh]">
          <h1 className="mb-5 text-2xl font-bold">{titulo}</h1>
          {children}
        </section>
      </div>
    </main>
  );
}
