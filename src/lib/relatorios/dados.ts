import "server-only";
import sharp from "sharp";
import { intervaloDoMes, mesLongo, dataPura } from "../datas";
import { FILTRO_CATEGORIA_ATITUDE, FILTRO_CATEGORIA_ATO } from "../dominio";
import { buscarIndicadores, type Indicadores } from "../indicadores";
import { clienteUsuario } from "../supabase/servidor";
import { mascarador, OCULTAVEIS, type Ocultavel } from "./ocultar";

export const LIMITE_REGISTROS = 400;
const LIMITE_FOTOS = 120;

export type PedidoRelatorio = { tipo: "mensal" | "periodo" | "externo"; empresa?: string; obra?: string; outra?: string; categoria?: string; ocultar: Ocultavel[]; inicio: string; fim: string; mes?: string };
const OMITIDO = "[nome omitido]";

/** Reúne tudo com a permissão de quem pediu. Autor e envolvido nunca entram no resultado. */
export async function montarDados(p: PedidoRelatorio) {
  const db = await clienteUsuario();
  const de = `${p.inicio}T00:00:00-03:00`;
  const ate = `${p.fim}T23:59:59.999-03:00`;
  let qa = db.from("atos_inseguros")
    .select("id, numero, criado_em, local, categoria, descricao, consequencia, risco_iminente, status, classificacao, responsavel_nome, prazo, acao_corretiva, concluido_em, outra_empresa, obras(nome), fotos(caminho, tipo)", { count: "exact" }).throwOnError()
    .gte("criado_em", de).lte("criado_em", ate);
  let qr = db.from("reconhecimentos")
    .select("id, numero, criado_em, local, categoria, descricao, status, reconhecido_nome, reconhecido_funcao, outra_empresa, obras(nome), fotos(caminho)", { count: "exact" }).throwOnError()
    .neq("status", "nao_validado").gte("criado_em", de).lte("criado_em", ate);
  if (p.obra) { qa = qa.eq("obra_id", p.obra); qr = qr.eq("obra_id", p.obra); }
  if (p.empresa) { qa = qa.eq("empresa_id", p.empresa); qr = qr.eq("empresa_id", p.empresa); }
  if (p.outra) { qa = qa.eq("outra_empresa", p.outra); qr = qr.eq("outra_empresa", p.outra); }
  const [tipoCategoria, categoria] = p.categoria?.split(":") ?? [];
  const mostra = { atos: tipoCategoria !== "atitude", atitudes: tipoCategoria !== "ato" };
  if (categoria) { qa = qa.eq("categoria", categoria); qr = qr.eq("categoria", categoria); }
  const oculta = (o: Ocultavel) => p.ocultar.includes(o);
  const filtro = { empresa: p.empresa, obra: p.obra, outra: p.outra };
  let anterior: Indicadores | null = null;
  let mesAnterior = "";
  if (p.mes) {
    const [a, m] = p.mes.split("-").map(Number);
    mesAnterior = new Date(Date.UTC(a, m - 2, 1)).toISOString().slice(0, 7);
    anterior = await buscarIndicadores({ ...filtro, ...intervaloDoMes(mesAnterior) });
  }
  const [ra, rr, indicadores, empresa, obra, semCategoria] = await Promise.all([
    qa.order("criado_em", { ascending: false }).limit(LIMITE_REGISTROS),
    qr.order("criado_em", { ascending: false }).limit(LIMITE_REGISTROS),
    buscarIndicadores({ ...filtro, inicio: p.inicio, fim: p.fim, categoria: p.categoria }),
    p.empresa ? db.from("empresas").select("nome, cnpj").throwOnError().eq("id", p.empresa).maybeSingle() : null,
    p.obra ? db.from("obras").select("nome, cidade").throwOnError().eq("id", p.obra).maybeSingle() : null,
    p.categoria ? buscarIndicadores({ ...filtro, inicio: p.inicio, fim: p.fim }) : null,
  ]);
  let atos = mostra.atos ? ra.data : [];
  let reconhecimentos = mostra.atitudes ? rr.data : [];
  const totalFotos = [...atos, ...reconhecimentos].reduce((n, x) => n + x.fotos.length, 0);

  const todas = oculta("fotos") ? [] : [...atos.flatMap((a) => a.fotos.map((f) => f.caminho)), ...reconhecimentos.flatMap((r) => r.fotos.map((f) => f.caminho))];
  const fotos = new Map<string, Buffer>();
  const fila = todas.slice(0, LIMITE_FOTOS);
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let c = fila.shift(); c; c = fila.shift()) {
      const { data } = await db.storage.from("fotos").download(c);
      if (data) fotos.set(c, await sharp(Buffer.from(await data.arrayBuffer())).resize(520, 390, { fit: "cover" }).jpeg({ quality: 68 }).toBuffer());
    }
  }));

  // A ocultação acontece aqui, antes de montar o arquivo: PDF e Excel nunca recebem o que foi omitido.
  if (p.ocultar.length) {
    let limpar = (v: string) => v;
    if (oculta("pessoas")) {
      let qi = db.from("atos_identificacao").select("autor_nome, envolvido_nome, atos_inseguros!inner(criado_em, obra_id, empresa_id)").throwOnError()
        .gte("atos_inseguros.criado_em", de).lte("atos_inseguros.criado_em", ate);
      if (p.obra) qi = qi.eq("atos_inseguros.obra_id", p.obra);
      if (p.empresa) qi = qi.eq("atos_inseguros.empresa_id", p.empresa);
      const [{ data: citados }, { data: equipe }] = await Promise.all([qi.order("atos_inseguros(criado_em)", { ascending: false }).limit(1000), db.from("usuarios").select("nome").throwOnError().limit(1000)]);
      limpar = mascarador([...citados.flatMap((c) => [c.autor_nome, c.envolvido_nome]), ...equipe.map((u) => u.nome), ...atos.map((a) => a.responsavel_nome), ...reconhecimentos.map((r) => r.reconhecido_nome)], OMITIDO);
    }
    if (oculta("empresas")) {
      const { data: outras } = await db.rpc("outras_empresas").throwOnError();
      const antes = limpar, semEmpresas = mascarador(outras, "[empresa omitida]");
      limpar = (v) => semEmpresas(antes(v));
      indicadores.por_outra_empresa = [];
    }
    const texto = <T extends string | null>(v: T) => (v === null ? v : oculta("textos") ? "[texto omitido]" : limpar(v)) as T;
    const comuns = <T extends { local: string; descricao: string; outra_empresa: string | null }>(x: T): T => ({ ...x, local: limpar(x.local), descricao: texto(x.descricao), outra_empresa: x.outra_empresa && oculta("empresas") ? "[empresa omitida]" : x.outra_empresa });
    atos = atos.map((a) => ({ ...comuns(a), consequencia: texto(a.consequencia), acao_corretiva: texto(a.acao_corretiva), responsavel_nome: a.responsavel_nome && oculta("pessoas") ? OMITIDO : a.responsavel_nome }));
    reconhecimentos = reconhecimentos.map((r) => ({ ...comuns(r), ...(oculta("pessoas") ? { reconhecido_nome: OMITIDO, reconhecido_funcao: null } : {}) }));
  }

  // Todo recorte se declara: quem lê precisa saber que existe mais do que está no papel.
  const recorte: string[] = [];
  if (p.outra) recorte.push(`Somente registros com a empresa envolvida: ${p.outra}.`);
  if (p.tipo === "externo") {
    recorte.push(p.obra ? `Somente a obra ${obra?.data?.nome}. Outras obras não estão incluídas.` : "Inclui as obras que a pessoa que gerou o relatório pode consultar.");
    if (semCategoria) {
      const fora = semCategoria.atos + semCategoria.atitudes - indicadores.atos - indicadores.atitudes;
      recorte.push(`Somente a categoria ${{ ...FILTRO_CATEGORIA_ATO, ...FILTRO_CATEGORIA_ATITUDE }[p.categoria!]} (${mostra.atos ? "atos inseguros" : "atitudes seguras"}). ${fora === 1 ? "Há 1 registro" : `Há ${fora} registros`} de outras categorias no mesmo período e local que não ${fora === 1 ? "aparece" : "aparecem"} aqui.`);
    } else recorte.push("Inclui todas as categorias.");
    recorte.push(p.ocultar.length ? `Informações omitidas a pedido de quem gerou: ${p.ocultar.map((o) => OCULTAVEIS[o].toLowerCase() + (o === "fotos" ? ` (${totalFotos} nos registros listados)` : "")).join("; ")}.` : "Nenhuma informação foi omitida a pedido de quem gerou.");
    recorte.push("Nunca aparecem em relatórios: quem fez o registro e quem estava envolvido em ato inseguro.");
    if (mostra.atitudes) recorte.push("Atitudes seguras não validadas pela gestão não são contadas.");
    recorte.push("Os registros completos e o histórico permanecem no aplicativo Atitude Segura.");
  }
  const avisos = [
    ((mostra.atos && (ra.count ?? 0) > LIMITE_REGISTROS) || (mostra.atitudes && (rr.count ?? 0) > LIMITE_REGISTROS)) && `Estão listados os ${LIMITE_REGISTROS} registros mais recentes de cada tipo. Os indicadores consideram todos. Para ver os demais, reduza o período.`,
    todas.length > fotos.size && `Foram incluídas ${fotos.size} de ${todas.length} fotografias. As demais estão no aplicativo.`,
  ].filter((x): x is string => !!x);
  return {
    pedido: p, atos, reconhecimentos, mostra, recorte, indicadores, anterior, mesAnterior, fotos, avisos,
    empresa: empresa?.data ?? null, obra: obra?.data ?? null,
    periodo: p.mes ? mesLongo(p.mes) : `${dataPura(p.inicio)} a ${dataPura(p.fim)}`,
    titulo: p.tipo === "externo" ? "Relatório de segurança para auditoria" : p.mes ? "Desempenho mensal de segurança" : "Relatório de segurança",
    geradoEm: new Date(),
  };
}
export type DadosRelatorio = Awaited<ReturnType<typeof montarDados>>;

export function linhasDoResumo(d: DadosRelatorio): [string, string | number, string | number | null][] {
  const dias = (v: number | null) => (v === null ? "—" : String(v).replace(".", ","));
  const l = (nome: string, k: keyof Indicadores): [string, number, number | null] => [nome, d.indicadores[k] as number, d.anterior ? (d.anterior[k] as number) : null];
  const atos: ReturnType<typeof linhasDoResumo> = [
    l("Atos inseguros registrados", "atos"), l("Riscos críticos em aberto", "criticos_abertos"),
    l("Aguardando análise", "aguardando_analise"), l("Ações corretivas pendentes", "acoes_pendentes"), l("Ações corretivas atrasadas", "acoes_atrasadas"), l("Ações corretivas concluídas", "acoes_concluidas"),
    ["Tempo médio de tratativa (dias)", dias(d.indicadores.dias_tratativa), d.anterior ? dias(d.anterior.dias_tratativa) : null],
  ];
  return [...(d.mostra.atos ? atos : []), ...(d.mostra.atitudes ? [l("Atitudes seguras reconhecidas", "atitudes")] : []), l("Pessoas que registraram", "participantes")];
}
