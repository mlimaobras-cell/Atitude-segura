"use client";
import { useEffect, useState } from "react";

export type ObraOpcao = { id: string; nome: string; empresa_id: string; empresa_nome: string; permite_anonimo: boolean; contato_nome: string | null; contato_telefone: string | null };
export type PessoaOpcao = { id: string; nome: string; funcao: string | null };

/** Empresa e obra: para quem só tem uma obra, já vem preenchido e não exige toque. */
export function CampoObra({ obras, obra, mudar }: { obras: ObraOpcao[]; obra: ObraOpcao; mudar: (o: ObraOpcao) => void }) {
  const [agora, setAgora] = useState("");
  useEffect(() => {
    const t = () => setAgora(new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date()));
    t();
    const i = setInterval(t, 30000);
    return () => clearInterval(i);
  }, []);
  const empresas = [...new Map(obras.map((o) => [o.empresa_id, o.empresa_nome]))];
  const daEmpresa = obras.filter((o) => o.empresa_id === obra.empresa_id);
  const linha = (nome: string, valor: string) => <p><span className="text-slate-600">{nome}: </span><b className="font-semibold text-marinho-900">{valor}</b></p>;
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 text-sm">
      {empresas.length > 1 ? (
        <div><label className="rotulo" htmlFor="empresa">Empresa</label>
          <select id="empresa" className="campo" value={obra.empresa_id} onChange={(e) => mudar(obras.find((o) => o.empresa_id === e.target.value)!)}>
            {empresas.map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}
          </select></div>
      ) : linha("Empresa", obra.empresa_nome)}
      {daEmpresa.length > 1 ? (
        <div><label className="rotulo" htmlFor="obra">Obra</label>
          <select id="obra" className="campo" value={obra.id} onChange={(e) => mudar(obras.find((o) => o.id === e.target.value)!)}>
            {daEmpresa.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
          </select></div>
      ) : linha("Obra", obra.nome)}
      {linha("Data e hora", agora || "…")}
    </div>
  );
}

/** Texto livre com sugestões das empresas já citadas. O banco unifica maiúsculas e espaços. */
export function CampoOutraEmpresa({ sugestoes, valor, dica }: { sugestoes: string[]; valor?: string | null; dica?: string }) {
  return (
    <div><label className="rotulo" htmlFor="outra_empresa">Outra empresa envolvida <span className="font-normal text-slate-600">(opcional)</span></label>
      <input id="outra_empresa" name="outra_empresa" className="campo" list="outras-empresas" autoComplete="off" minLength={2} maxLength={120} defaultValue={valor ?? ""} placeholder="ex.: nome da terceirizada" aria-describedby={dica ? "outra-dica" : undefined} />
      <datalist id="outras-empresas">{sugestoes.map((s) => <option key={s} value={s} />)}</datalist>
      {dica && <p id="outra-dica" className="mt-1 text-sm text-slate-600">{dica}</p>}
    </div>
  );
}

export function CampoCategoria({ nome, opcoes, cor, titulo }: { nome: string; opcoes: Record<string, string>; cor: "laranja" | "verde"; titulo: string }) {
  const marcado = cor === "laranja" ? "has-checked:border-laranja-700 has-checked:bg-laranja-50 has-checked:text-laranja-800" : "has-checked:border-verde-700 has-checked:bg-verde-50 has-checked:text-verde-800";
  return (
    <fieldset>
      <legend className="rotulo">{titulo}</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {Object.entries(opcoes).map(([v, r]) => (
          <label key={v} className={`flex min-h-13 cursor-pointer items-center rounded-lg border-2 border-slate-300 bg-white px-3 py-2 text-sm leading-tight font-medium has-focus-visible:outline-3 has-focus-visible:outline-laranja-400 has-checked:font-semibold ${marcado}`}>
            <input type="radio" name={nome} value={v} className="sr-only" required /> {r}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Escolhe um colega da lista ou aceita um nome digitado (ex.: terceirizado sem cadastro). */
export function CampoPessoa({ id, rotulo, pessoas, obrigatorio, dica, aoEscolher }: { id: string; rotulo: string; pessoas: PessoaOpcao[]; obrigatorio?: boolean; dica?: string; aoEscolher?: (p: PessoaOpcao | undefined) => void }) {
  const [texto, setTexto] = useState("");
  const [aberto, setAberto] = useState(false);
  const [escolhida, setEscolhida] = useState<PessoaOpcao>();
  const limpa = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const achadas = texto.trim().length >= 2 && !escolhida ? pessoas.filter((p) => limpa(p.nome).includes(limpa(texto.trim()))).slice(0, 5) : [];
  const definir = (p?: PessoaOpcao) => { setEscolhida(p); aoEscolher?.(p); };
  return (
    <div>
      <label className="rotulo" htmlFor={id}>{rotulo}</label>
      <input id={id} name={`${id}_nome`} className="campo" autoComplete="off" value={texto} required={obrigatorio} minLength={3} maxLength={120} placeholder="Digite o nome" aria-describedby={dica ? `${id}-dica` : undefined}
        onFocus={() => setAberto(true)} onChange={(e) => { setTexto(e.target.value); setAberto(true); if (escolhida) definir(undefined); }} />
      <input type="hidden" name={`${id}_id`} value={escolhida?.id ?? ""} />
      {aberto && achadas.length > 0 && (
        <ul className="mt-1 overflow-hidden rounded-lg border border-slate-300 bg-white" aria-label="Colegas encontrados">
          {achadas.map((p) => (
            <li key={p.id} className="border-b border-slate-200 last:border-0">
              <button type="button" className="min-h-12 w-full px-3 py-2 text-left" onClick={() => { setTexto(p.nome); setAberto(false); definir(p); }}>
                <span className="font-semibold">{p.nome}</span>{p.funcao && <span className="text-sm text-slate-600"> · {p.funcao}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {dica && <p id={`${id}-dica`} className="mt-1 text-sm text-slate-600">{dica}</p>}
    </div>
  );
}
