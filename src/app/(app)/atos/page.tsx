import type { Metadata } from "next";
import Link from "next/link";
import { Filtros } from "@/components/filtros";
import { Paginacao, SeloIminente, SeloRisco, SeloStatus, Titulo, Vazio } from "@/components/ui";
import { data, dataPura, hojeISO } from "@/lib/datas";
import { CATEGORIAS_ATO, RISCOS, STATUS_ATO, rotulo } from "@/lib/dominio";
import { filtroOutraEmpresa, lerParametros } from "@/lib/parametros";
import { exigirUsuario } from "@/lib/sessao";
import { clienteUsuario } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Atos inseguros" };
const POR_PAGINA = 25;
const lista = (m: Record<string, string>) => Object.entries(m).map(([valor, texto]) => ({ valor, texto }));

export default async function Pagina({ searchParams }: PageProps<"/atos">) {
  const u = await exigirUsuario();
  const p = lerParametros(await searchParams);
  const f = {
    obra: p.id("obra"),
    status: p.de("status", { ...STATUS_ATO, pendentes: "" }),
    categoria: p.de("categoria", CATEGORIAS_ATO),
    risco: p.de("risco", RISCOS),
    meus: p.txt("meus") && "1",
    atrasados: p.txt("atrasados") && "1",
    outra: p.txt("outra"),
  };
  const db = await clienteUsuario();
  let q = db.from("atos_inseguros").select("id, numero, criado_em, local, categoria, descricao, status, classificacao, risco_iminente, prazo, responsavel_nome, outra_empresa, obras(nome)", { count: "exact" }).throwOnError();
  if (f.obra) q = q.eq("obra_id", f.obra);
  if (f.status === "pendentes") q = q.in("status", ["novo", "em_analise"]);
  else if (f.status) q = q.eq("status", f.status);
  if (f.categoria) q = q.eq("categoria", f.categoria);
  if (f.risco) q = q.eq("classificacao", f.risco);
  if (f.meus) q = q.eq("responsavel_id", u.id);
  if (f.atrasados) q = q.in("status", ["acao_definida", "em_andamento"]).lt("prazo", hojeISO());
  if (f.outra) q = q.eq("outra_empresa", f.outra);
  const inicio = (p.pagina - 1) * POR_PAGINA;
  const [{ data: atos, count }, { data: obras }, { data: outras }] = await Promise.all([
    q.order("criado_em", { ascending: false }).range(inicio, inicio + POR_PAGINA - 1),
    db.from("obras").select("id, nome").throwOnError().order("nome"),
    db.rpc("outras_empresas").throwOnError(),
  ]);
  const filtrado = Object.values(f).some(Boolean);
  const hoje = hojeISO();
  return (
    <>
      <Titulo>{f.meus ? "Ações sob sua responsabilidade" : "Atos inseguros"}</Titulo>
      <Filtros base="/atos" valores={f} filtros={[
        ...((obras?.length ?? 0) > 1 ? [{ nome: "obra", rotulo: "Obra", opcoes: obras!.map((o) => ({ valor: o.id, texto: o.nome })) }] : []),
        { nome: "status", rotulo: "Status", opcoes: [{ valor: "pendentes", texto: "Aguardando análise" }, ...lista(STATUS_ATO)] },
        { nome: "categoria", rotulo: "Categoria", opcoes: lista(CATEGORIAS_ATO) },
        { nome: "risco", rotulo: "Risco", opcoes: lista(RISCOS) },
        { nome: "atrasados", rotulo: "Prazo", opcoes: [{ valor: "1", texto: "Somente atrasados" }] },
        { nome: "meus", rotulo: "Responsável", opcoes: [{ valor: "1", texto: "Sob minha responsabilidade" }] },
        ...(u.perfil === "colaborador" ? [] : filtroOutraEmpresa(outras)),
      ]} />
      {!atos?.length ? (
        <Vazio titulo={filtrado ? "Nenhum registro com estes filtros" : "Nenhum ato inseguro registrado"} acao={filtrado ? <Link href="/atos" className="botao-claro">Limpar filtros</Link> : undefined}>{filtrado ? undefined : "Quando alguém registrar uma situação, ela aparece aqui para análise."}</Vazio>
      ) : (
        <ul className="space-y-3">
          {atos.map((a) => (
            <li key={a.id}>
              <Link href={`/atos/${a.id}`} className={`cartao block hover:border-marinho-600 ${a.risco_iminente && !["concluido", "encerrado"].includes(a.status) ? "border-l-4 border-l-vermelho-700" : ""}`}>
                <div className="flex flex-wrap items-center gap-1.5">{a.risco_iminente && <SeloIminente />}<SeloRisco risco={a.classificacao} /><SeloStatus status={a.status} /></div>
                <p className="mt-2 font-semibold text-marinho-900">{rotulo(CATEGORIAS_ATO, a.categoria)} <span className="font-normal text-slate-600">· {a.local}</span></p>
                <p className="mt-0.5 line-clamp-2 text-slate-700 wrap-anywhere">{a.descricao}</p>
                <p className="mt-2 flex flex-wrap gap-x-3 text-sm text-slate-600">
                  <span className="tabular-nums">{a.numero}</span><span>{data(a.criado_em)}</span><span>{a.obras?.nome}</span>{a.outra_empresa && <span>Com {a.outra_empresa}</span>}
                  {a.responsavel_nome && <span>Resp.: {a.responsavel_nome}</span>}
                  {a.prazo && !["concluido", "encerrado"].includes(a.status) && <span className={a.prazo < hoje ? "font-semibold text-vermelho-700" : ""}>{a.prazo < hoje ? "Atrasado desde" : "Prazo"} {dataPura(a.prazo)}</span>}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Paginacao pagina={p.pagina} total={count ?? 0} porPagina={POR_PAGINA} parametros={f} />
    </>
  );
}
