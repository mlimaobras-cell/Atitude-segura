import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GaleriaFotos } from "@/components/fotos-ver";
import { LinhaDoTempo } from "@/components/linha-do-tempo";
import { Aviso, SeloIminente, SeloRisco, SeloStatus, Titulo } from "@/components/ui";
import { dataHora, dataPura, hojeISO } from "@/lib/datas";
import { CATEGORIAS_ATO, rotulo } from "@/lib/dominio";
import { ehId } from "@/lib/parametros";
import { exigirUsuario } from "@/lib/sessao";
import { clienteUsuario } from "@/lib/supabase/servidor";
import { Tratativa } from "./formulario";

export const metadata: Metadata = { title: "Ato inseguro" };

function Dado({ nome, children }: { nome: string; children: React.ReactNode }) {
  return <div><dt className="text-sm text-slate-600">{nome}</dt><dd className="font-medium wrap-anywhere">{children}</dd></div>;
}

export default async function Pagina({ params }: PageProps<"/atos/[id]">) {
  const u = await exigirUsuario();
  const { id } = await params;
  if (!ehId(id)) notFound();
  const db = await clienteUsuario();
  const { data: a } = await db.from("atos_inseguros").select("*, obras(nome, empresas(nome)), fotos(caminho, tipo), atos_identificacao(autor_nome, envolvido_nome)").throwOnError().eq("id", id).maybeSingle();
  if (!a) notFound();
  const [{ data: eventos }, { data: responsaveis }, { data: outras }] = await Promise.all([
    db.from("historico").select("*").throwOnError().eq("ato_id", id).order("id", { ascending: false }),
    u.perfil === "colaborador" ? { data: null } : db.rpc("responsaveis_da_obra", { p_obra: a.obra_id }).throwOnError(),
    u.perfil === "colaborador" ? { data: null } : db.rpc("outras_empresas").throwOnError(),
  ]);
  const gestao = !!responsaveis?.length;
  const responsavel = a.responsavel_id === u.id && ["acao_definida", "em_andamento"].includes(a.status);
  const aberto = !["concluido", "encerrado"].includes(a.status);
  const quem = a.atos_identificacao;
  const fotos = (tipo: string) => a.fotos.filter((f) => f.tipo === tipo).map((f) => f.caminho);
  return (
    <>
      <Titulo voltar={u.perfil === "colaborador" ? "/meus-registros" : "/atos"} apoio={<span className="tabular-nums">{a.numero}</span>}>{rotulo(CATEGORIAS_ATO, a.categoria)}</Titulo>
      <div className="mb-4 flex flex-wrap gap-2">{a.risco_iminente && <SeloIminente />}<SeloRisco risco={a.classificacao} /><SeloStatus status={a.status} /></div>
      {aberto && (a.risco_iminente || a.classificacao === "critico") && (
        <div className="mb-4"><Aviso tom="erro"><b>Intervenção imediata necessária.</b> Paralise a atividade, isole a área e confirme que a Segurança do Trabalho foi comunicada antes de seguir com a tratativa.</Aviso></div>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-4">
          <section className="cartao space-y-4">
            <h2 className="text-xl font-bold">O que foi visto</h2>
            <p className="whitespace-pre-line wrap-anywhere">{a.descricao}</p>
            <dl className="grid grid-cols-2 gap-3">
              <Dado nome="Data e hora">{dataHora(a.ocorrido_em)}</Dado><Dado nome="Local">{a.local}</Dado>
              <Dado nome="Obra">{a.obras?.nome}</Dado><Dado nome="Empresa">{a.obras?.empresas?.nome ?? "—"}</Dado>
              {a.outra_empresa && <Dado nome="Outra empresa envolvida">{a.outra_empresa}</Dado>}
              {a.consequencia && <Dado nome="Consequência possível">{a.consequencia}</Dado>}
              {(a.anonimo || quem) && <Dado nome="Registrado por">{a.anonimo ? "Anônimo" : quem?.autor_nome}</Dado>}
              {quem?.envolvido_nome && <Dado nome="Pessoa envolvida (sigiloso)">{quem.envolvido_nome}</Dado>}
            </dl>
            <GaleriaFotos caminhos={fotos("registro")} legenda="Foto da situação" />
          </section>
          {(a.acao_corretiva || a.responsavel_nome) && (
            <section className="cartao space-y-4">
              <h2 className="text-xl font-bold">Ação corretiva</h2>
              {a.acao_corretiva && <p className="whitespace-pre-line wrap-anywhere">{a.acao_corretiva}</p>}
              <dl className="grid grid-cols-2 gap-3">
                {a.responsavel_nome && <Dado nome="Responsável">{a.responsavel_nome}</Dado>}
                {a.prazo && <Dado nome="Prazo"><span className={aberto && a.prazo < hojeISO() ? "text-vermelho-700" : ""}>{dataPura(a.prazo)}{aberto && a.prazo < hojeISO() && " (atrasado)"}</span></Dado>}
                {a.concluido_em && <Dado nome="Concluído em">{dataHora(a.concluido_em)}</Dado>}
              </dl>
              <GaleriaFotos caminhos={fotos("evidencia")} legenda="Foto da correção" />
            </section>
          )}
        </div>
        <div className="space-y-4">
          {(gestao || responsavel) && (
            <section className="cartao"><h2 className="mb-3 text-xl font-bold">{gestao ? "Tratativa" : "Atualizar andamento"}</h2>
              <Tratativa key={`${a.status}-${eventos?.length}`} ato={a} responsaveis={responsaveis ?? []} outrasEmpresas={outras ?? []} gestao={gestao} /></section>
          )}
          <section className="cartao"><h2 className="mb-3 text-xl font-bold">Histórico</h2><LinhaDoTempo eventos={eventos ?? []} /></section>
        </div>
      </div>
    </>
  );
}
