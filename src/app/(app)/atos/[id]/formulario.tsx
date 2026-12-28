"use client";
import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import { CampoOutraEmpresa } from "@/components/campos-registro";
import { CampoFotos, type Foto } from "@/components/fotos-campo";
import { Aviso } from "@/components/ui";
import { RISCOS, STATUS_ATO, TRANSICOES, type StatusAto } from "@/lib/dominio";
import { hojeISO } from "@/lib/datas";
import type { Resultado } from "@/lib/erros";
import { andamento, tratar } from "./acoes";

type Ato = { id: string; status: string; classificacao: string | null; responsavel_id: string | null; responsavel_nome: string | null; prazo: string | null; acao_corretiva: string | null; exige_evidencia: boolean; outra_empresa: string | null };

export function Tratativa({ ato, responsaveis, gestao, outrasEmpresas }: { outrasEmpresas: string[]; ato: Ato; responsaveis: { id: string; nome: string; funcao: string | null }[]; gestao: boolean }) {
  const atual = ato.status as StatusAto;
  const [status, setStatus] = useState<StatusAto>(atual);
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [ocupado, setOcupado] = useState(false);
  const [r, setR] = useState<Resultado>({});
  const fechado = atual === "concluido" || atual === "encerrado";
  const comPlano = ["acao_definida", "em_andamento", "concluido"].includes(status) && !fechado;
  const opcoes = gestao ? TRANSICOES[atual] : TRANSICOES[atual].filter((s) => s === "em_andamento" || s === "concluido");
  const lista = responsaveis.some((p) => p.id === ato.responsavel_id) || !ato.responsavel_id ? responsaveis : [{ id: ato.responsavel_id, nome: ato.responsavel_nome ?? "", funcao: null }, ...responsaveis];
  const precisaComentario = (status === "encerrado" && atual !== "concluido" && atual !== "encerrado") || (fechado && status !== atual && status !== "encerrado");

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    fotos.forEach((x) => f.append("fotos", x.arquivo));
    setOcupado(true);
    setR({});
    try {
      const x = await (gestao ? tratar(ato.id, f) : andamento(ato.id, f));
      setR(x);
      if (x.ok) setFotos([]);
    } catch {
      setR({ erro: "Sem conexão. Tente novamente." });
    }
    setOcupado(false);
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      {gestao && !fechado && (
        <>
          <fieldset>
            <legend className="rotulo">Classificação do risco</legend>
            <div className="grid grid-cols-4 gap-2">
              {Object.entries(RISCOS).map(([v, n]) => (
                <label key={v} className={`flex min-h-12 cursor-pointer items-center justify-center rounded-lg border-2 border-slate-300 text-sm font-semibold has-focus-visible:outline-3 has-focus-visible:outline-laranja-400 ${v === "critico" ? "has-checked:border-vermelho-700 has-checked:bg-vermelho-700 has-checked:text-white" : "has-checked:border-marinho-900 has-checked:bg-marinho-900 has-checked:text-white"}`}>
                  <input type="radio" name="classificacao" value={v} defaultChecked={ato.classificacao === v} required={comPlano} className="sr-only" /> {n}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="rotulo" htmlFor="responsavel">Responsável pela correção</label>
              <select id="responsavel" name="responsavel" className="campo" defaultValue={ato.responsavel_id ?? ""} required={comPlano}>
                <option value="">Escolha</option>{lista.map((p) => <option key={p.id} value={p.id}>{p.nome}{p.funcao ? ` · ${p.funcao}` : ""}</option>)}
              </select></div>
            <div><label className="rotulo" htmlFor="prazo">Prazo</label>
              <input id="prazo" name="prazo" type="date" className="campo" defaultValue={ato.prazo ?? ""} min={ato.prazo && ato.prazo < hojeISO() ? ato.prazo : hojeISO()} required={comPlano} /></div>
          </div>
          <div><label className="rotulo" htmlFor="acao">Ação corretiva</label>
            <textarea id="acao" name="acao" className="campo" rows={3} maxLength={2000} defaultValue={ato.acao_corretiva ?? ""} required={comPlano} placeholder="O que precisa ser feito para eliminar o risco" /></div>
          <label className="flex min-h-11 items-center gap-3 font-medium"><input type="checkbox" name="exige_evidencia" value="sim" defaultChecked={ato.exige_evidencia} className="size-5 accent-marinho-900" /> Exigir foto da correção para concluir</label>
          <CampoOutraEmpresa sugestoes={outrasEmpresas} valor={ato.outra_empresa} />
        </>
      )}
      {/* Com o registro fechado, os dados da tratativa vão ocultos, sem mudança. */}
      {gestao && fechado && (
        <>
          <input type="hidden" name="classificacao" value={ato.classificacao ?? ""} /><input type="hidden" name="responsavel" value={ato.responsavel_id ?? ""} />
          <input type="hidden" name="prazo" value={ato.prazo ?? ""} /><input type="hidden" name="acao" value={ato.acao_corretiva ?? ""} />
          <input type="hidden" name="exige_evidencia" value={ato.exige_evidencia ? "sim" : ""} /><input type="hidden" name="outra_empresa" value={ato.outra_empresa ?? ""} />
        </>
      )}
      <div><label className="rotulo" htmlFor="status">Status</label>
        <select id="status" name="status" className="campo" value={status} onChange={(e) => setStatus(e.target.value as StatusAto)}>
          <option value={atual}>{STATUS_ATO[atual]} (atual)</option>{opcoes.map((s) => <option key={s} value={s}>{STATUS_ATO[s]}</option>)}
        </select></div>
      {(atual === "acao_definida" || atual === "em_andamento") && <div><p className="rotulo">Foto da correção {ato.exige_evidencia ? "(exigida para concluir)" : "(opcional)"}</p><CampoFotos fotos={fotos} mudar={setFotos} /></div>}
      <div><label className="rotulo" htmlFor="comentario">Comentário {precisaComentario ? "" : <span className="font-normal text-slate-600">(opcional)</span>}</label>
        <textarea id="comentario" name="comentario" className="campo" rows={2} maxLength={1000} required={precisaComentario} aria-describedby="comentario-dica" />
        <p id="comentario-dica" className="mt-1 text-sm text-slate-600">Quem registrou e o responsável também leem. Não cite o nome de pessoas envolvidas.</p></div>
      {r.erro && <Aviso tom="erro">{r.erro}</Aviso>}
      {r.ok && <Aviso tom="ok">Atualização salva.</Aviso>}
      <button className="botao-primario w-full" disabled={ocupado}>{ocupado && <LoaderCircle size={18} className="animate-spin" aria-hidden />} Salvar</button>
    </form>
  );
}
