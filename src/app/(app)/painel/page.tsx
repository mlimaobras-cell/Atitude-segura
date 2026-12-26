import type { Metadata } from "next";
import Link from "next/link";
import { Filtros } from "@/components/filtros";
import { BarrasCategoria, BarrasComparadas, EvolucaoMensal } from "@/components/graficos";
import { Titulo, Vazio } from "@/components/ui";
import { CATEGORIAS_ATITUDE, CATEGORIAS_ATO, FILTRO_CATEGORIA_ATITUDE, FILTRO_CATEGORIA_ATO, RISCOS, STATUS_ATO, rotulo } from "@/lib/dominio";
import { buscarIndicadores } from "@/lib/indicadores";
import { filtroOutraEmpresa, lerParametros } from "@/lib/parametros";
import { exigirPerfil } from "@/lib/sessao";
import { clienteUsuario } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Indicadores" };
const opcoes = (m: Record<string, string>, grupo?: string) => Object.entries(m).map(([valor, texto]) => ({ valor, texto, grupo }));

function Numero({ nome, valor, href, tom = "text-marinho-900", apoio }: { nome: string; valor: string | number; href?: string; tom?: string; apoio?: string }) {
  const corpo = <><span className={`block font-titulo text-4xl leading-none font-bold ${tom}`}>{valor}</span><span className="mt-1.5 block text-sm leading-tight font-medium">{nome}</span>{apoio && <span className="block text-sm text-slate-600">{apoio}</span>}</>;
  return href ? <Link href={href} className="cartao block hover:border-marinho-600">{corpo}</Link> : <div className="cartao">{corpo}</div>;
}
const Bloco = ({ titulo, apoio, children }: { titulo: string; apoio?: string; children: React.ReactNode }) => (
  <section className="cartao min-w-0"><h2 className="text-xl font-bold">{titulo}</h2>{apoio && <p className="text-sm text-slate-600">{apoio}</p>}<div className="mt-3">{children}</div></section>
);

export default async function Pagina({ searchParams }: PageProps<"/painel">) {
  await exigirPerfil("gestor", "admin");
  const p = lerParametros(await searchParams);
  const f = {
    empresa: p.id("empresa"), obra: p.id("obra"), inicio: p.data("inicio"), fim: p.data("fim"),
    categoria: p.de("categoria", { ...FILTRO_CATEGORIA_ATO, ...FILTRO_CATEGORIA_ATITUDE }), status: p.de("status", STATUS_ATO), responsavel: p.id("responsavel"), outra: p.txt("outra"),
  };
  const db = await clienteUsuario();
  const [i, { data: empresas }, { data: obras }, { data: resp }, { data: outras }] = await Promise.all([
    buscarIndicadores(f),
    db.from("empresas").select("id, nome").throwOnError().order("nome"),
    db.from("obras").select("id, nome").throwOnError().order("nome"),
    db.from("atos_inseguros").select("responsavel_id, responsavel_nome").throwOnError().not("responsavel_id", "is", null).order("responsavel_nome").limit(1000),
    db.rpc("outras_empresas").throwOnError(),
  ]);
  const responsaveis = [...new Map((resp ?? []).map((r) => [r.responsavel_id!, r.responsavel_nome!]))];
  const filtrado = Object.values(f).some(Boolean);
  const vazio = !i.atos && !i.atitudes;
  const soAtos = !!(f.status || f.responsavel);
  return (
    <>
      <Titulo>Indicadores</Titulo>
      <Filtros base="/painel" valores={f} filtros={[
        ...((empresas?.length ?? 0) > 1 ? [{ nome: "empresa", rotulo: "Empresa", opcoes: empresas!.map((o) => ({ valor: o.id, texto: o.nome })) }] : []),
        { nome: "obra", rotulo: "Obra", opcoes: (obras ?? []).map((o) => ({ valor: o.id, texto: o.nome })) },
        { nome: "inicio", rotulo: "De", tipo: "date" as const }, { nome: "fim", rotulo: "Até", tipo: "date" as const },
        { nome: "categoria", rotulo: "Categoria", opcoes: [...opcoes(FILTRO_CATEGORIA_ATO, "Atos inseguros"), ...opcoes(FILTRO_CATEGORIA_ATITUDE, "Atitudes seguras")] },
        { nome: "status", rotulo: "Status (atos)", opcoes: opcoes(STATUS_ATO) },
        { nome: "responsavel", rotulo: "Responsável (atos)", opcoes: responsaveis.map(([valor, texto]) => ({ valor, texto })) },
        ...filtroOutraEmpresa(outras),
      ]} />
      {vazio ? (
        <Vazio titulo={filtrado ? "Nenhum registro com estes filtros" : "Ainda não há registros"} acao={filtrado ? <Link href="/painel" className="botao-claro">Limpar filtros</Link> : undefined}>{filtrado ? undefined : "Os indicadores aparecem assim que a equipe começar a registrar."}</Vazio>
      ) : (
        <div className="space-y-4">
          {soAtos && <p className="text-sm text-slate-600">Status e responsável só existem em atos inseguros, por isso as atitudes seguras não entram neste filtro.</p>}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Numero nome="Atos inseguros" valor={i.atos} tom="text-laranja-700" apoio={i.anonimos ? `${i.anonimos} anônimo${i.anonimos > 1 ? "s" : ""}` : undefined} />
            <Numero nome="Atitudes seguras" valor={i.atitudes} tom="text-verde-700" apoio={`${i.atitudes_validadas} validada${i.atitudes_validadas === 1 ? "" : "s"}`} />
            <Numero nome="Riscos críticos em aberto" valor={i.criticos_abertos} tom={i.criticos_abertos ? "text-vermelho-700" : undefined} />
            <Numero nome="Aguardando análise" valor={i.aguardando_analise} href="/atos?status=pendentes" />
            <Numero nome="Ações corretivas pendentes" valor={i.acoes_pendentes} />
            <Numero nome="Ações atrasadas" valor={i.acoes_atrasadas} tom={i.acoes_atrasadas ? "text-vermelho-700" : undefined} href="/atos?atrasados=1" />
            <Numero nome="Ações concluídas" valor={i.acoes_concluidas} />
            <Numero nome="Tempo médio de tratativa" valor={i.dias_tratativa === null ? "—" : i.dias_tratativa < 0.1 ? "< 0,1 d" : `${String(i.dias_tratativa).replace(".", ",")} d`} apoio="do registro à conclusão" />
          </div>
          <Bloco titulo="Evolução mensal"><EvolucaoMensal dados={i.mensal} /></Bloco>
          <div className="grid items-start gap-4 lg:grid-cols-2">
            {!!i.categorias_ato.length && <Bloco titulo="Riscos mais frequentes"><BarrasCategoria rotulo="Categoria de risco" cor="#E8710A" dados={i.categorias_ato.map((c) => ({ nome: rotulo(CATEGORIAS_ATO, c.categoria), n: c.n }))} /></Bloco>}
            {!!i.categorias_atitude.length && <Bloco titulo="Atitudes mais reconhecidas"><BarrasCategoria rotulo="Categoria de atitude" cor="#0B6B45" dados={i.categorias_atitude.map((c) => ({ nome: rotulo(CATEGORIAS_ATITUDE, c.categoria), n: c.n }))} /></Bloco>}
            {!!i.atos && <Bloco titulo="Andamento dos atos inseguros"><BarrasCategoria rotulo="Status" cor="#1D4E89" dados={Object.entries(STATUS_ATO).filter(([k]) => i.por_status[k]).map(([k, nome]) => ({ nome, n: i.por_status[k] }))} /></Bloco>}
            {!!i.atos && <Bloco titulo="Classificação do risco"><BarrasCategoria rotulo="Risco" cor="#1D4E89" dados={Object.entries({ ...RISCOS, sem: "Ainda não classificado" }).filter(([k]) => i.por_risco[k]).map(([k, nome]) => ({ nome, n: i.por_risco[k] }))} /></Bloco>}
            {!!i.por_obra.length && <Bloco titulo="Registros por obra"><BarrasComparadas titulo="Registros por obra" dados={i.por_obra} /></Bloco>}
            {!!i.por_empresa.length && <Bloco titulo="Registros por empresa"><BarrasComparadas titulo="Registros por empresa" dados={i.por_empresa} /></Bloco>}
            {!!i.por_outra_empresa.length && <Bloco titulo="Registros com outras empresas" apoio="Em ordem alfabética. Só entram registros em que outra empresa foi informada."><BarrasComparadas titulo="Registros com outras empresas" dados={i.por_outra_empresa} /></Bloco>}
          </div>
          {!!i.participantes && (
            <Bloco titulo="Participação da equipe" apoio="Quem fez registros identificados, em ordem alfabética. Não é um ranking, e não mostra quem se envolveu em atos inseguros.">
              <p className="mb-2"><b>{i.participantes}</b> {i.participantes === 1 ? "pessoa participou" : "pessoas participaram"} neste período.</p>
              <div className="max-h-96 overflow-auto"><table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-white"><tr className="border-b border-slate-300"><th className="py-2">Colaborador</th><th className="py-2 text-right">Atos inseguros registrados</th><th className="py-2 pl-3 text-right">Elogios feitos</th></tr></thead>
                <tbody>{i.por_colaborador.map((c, k) => <tr key={k} className="border-b border-slate-200"><td className="py-2">{c.nome}</td><td className="py-2 text-right tabular-nums">{c.atos}</td><td className="py-2 text-right tabular-nums">{c.atitudes}</td></tr>)}</tbody>
              </table></div>
            </Bloco>
          )}
        </div>
      )}
    </>
  );
}
