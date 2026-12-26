"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";

export type Filtro = { nome: string; rotulo: string; tipo?: "date" | "month"; opcoes?: { grupo?: string; valor: string; texto: string }[] };

/** Filtros guardados no endereço da página: dá para voltar, atualizar e compartilhar com quem tem acesso. */
export function Filtros({ filtros, valores, base }: { filtros: Filtro[]; valores: Record<string, string | undefined>; base: string }) {
  const rota = useRouter();
  const [pendente, iniciar] = useTransition();
  const ativos = filtros.filter((f) => valores[f.nome]).length;
  const [aberto, setAberto] = useState(false);
  function aplicar(f: FormData) {
    const q = new URLSearchParams([...f.entries()].filter(([, v]) => v) as [string, string][]);
    setAberto(false);
    iniciar(() => rota.push(`${base}?${q}`));
  }
  return (
    <div className="mb-5 rounded-xl border border-slate-200 bg-white">
      <button type="button" onClick={() => setAberto(!aberto)} aria-expanded={aberto} className="flex min-h-12 w-full items-center gap-2 px-4 font-semibold text-marinho-900 md:hidden">
        <SlidersHorizontal size={18} aria-hidden /> Filtros{ativos ? ` (${ativos})` : ""}
        <ChevronDown size={18} className={`ml-auto ${aberto ? "rotate-180" : ""}`} aria-hidden />
      </button>
      <form key={JSON.stringify(valores)} onSubmit={(e) => { e.preventDefault(); aplicar(new FormData(e.currentTarget)); }} className={`${aberto ? "grid" : "hidden"} gap-3 p-4 max-md:border-t max-md:border-slate-200 sm:grid-cols-2 md:grid lg:grid-cols-4`}>
        {filtros.map((f) => (
          <div key={f.nome}>
            <label className="rotulo" htmlFor={`f-${f.nome}`}>{f.rotulo}</label>
            {f.opcoes ? (
              <select id={`f-${f.nome}`} name={f.nome} className="campo" defaultValue={valores[f.nome] ?? ""}>
                <option value="">Todos</option>
                {[...new Set(f.opcoes.map((o) => o.grupo))].map((g) => {
                  const itens = f.opcoes!.filter((o) => o.grupo === g).map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>);
                  return g ? <optgroup key={g} label={g}>{itens}</optgroup> : itens;
                })}
              </select>
            ) : <input id={`f-${f.nome}`} name={f.nome} type={f.tipo ?? "text"} className="campo" defaultValue={valores[f.nome] ?? ""} />}
          </div>
        ))}
        <div className="flex items-end gap-2">
          <button className="botao-primario flex-1" disabled={pendente}>Filtrar</button>
          {ativos > 0 && <Link href={base} className="botao-claro">Limpar</Link>}
        </div>
      </form>
    </div>
  );
}
