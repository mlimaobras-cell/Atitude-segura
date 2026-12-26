import "server-only";
import sharp from "sharp";
import { intervaloDoMes, mesLongo, dataPura } from "../datas";
import { buscarIndicadores, type Indicadores } from "../indicadores";
import { clienteUsuario } from "../supabase/servidor";

export const LIMITE_REGISTROS = 400;
const LIMITE_FOTOS = 120;

export type PedidoRelatorio = { tipo: "mensal" | "periodo"; empresa?: string; obra?: string; inicio: string; fim: string; mes?: string };

/** Reúne tudo com a permissão de quem pediu. Autor e envolvido nem são consultados. */
export async function montarDados(p: PedidoRelatorio) {
  const db = await clienteUsuario();
  const de = `${p.inicio}T00:00:00-03:00`;
  const ate = `${p.fim}T23:59:59.999-03:00`;
  let qa = db.from("atos_inseguros")
    .select("id, numero, criado_em, local, categoria, descricao, consequencia, risco_iminente, status, classificacao, responsavel_nome, prazo, acao_corretiva, concluido_em, obras(nome), fotos(caminho, tipo)", { count: "exact" }).throwOnError()
    .gte("criado_em", de).lte("criado_em", ate);
  let qr = db.from("reconhecimentos")
    .select("id, numero, criado_em, local, categoria, descricao, status, reconhecido_nome, reconhecido_funcao, obras(nome), fotos(caminho)", { count: "exact" }).throwOnError()
    .neq("status", "nao_validado").gte("criado_em", de).lte("criado_em", ate);
  if (p.obra) { qa = qa.eq("obra_id", p.obra); qr = qr.eq("obra_id", p.obra); }
  if (p.empresa) { qa = qa.eq("empresa_id", p.empresa); qr = qr.eq("empresa_id", p.empresa); }
  const filtro = { empresa: p.empresa, obra: p.obra };
  let anterior: Indicadores | null = null;
  let mesAnterior = "";
  if (p.mes) {
    const [a, m] = p.mes.split("-").map(Number);
    mesAnterior = new Date(Date.UTC(a, m - 2, 1)).toISOString().slice(0, 7);
    anterior = await buscarIndicadores({ ...filtro, ...intervaloDoMes(mesAnterior) });
  }
  const [ra, rr, indicadores, empresa, obra] = await Promise.all([
    qa.order("criado_em", { ascending: false }).limit(LIMITE_REGISTROS),
    qr.order("criado_em", { ascending: false }).limit(LIMITE_REGISTROS),
    buscarIndicadores({ ...filtro, inicio: p.inicio, fim: p.fim }),
    p.empresa ? db.from("empresas").select("nome, cnpj").throwOnError().eq("id", p.empresa).maybeSingle() : null,
    p.obra ? db.from("obras").select("nome, cidade").throwOnError().eq("id", p.obra).maybeSingle() : null,
  ]);

  const todas = [...ra.data.flatMap((a) => a.fotos.map((f) => f.caminho)), ...rr.data.flatMap((r) => r.fotos.map((f) => f.caminho))];
  const fotos = new Map<string, Buffer>();
  const fila = todas.slice(0, LIMITE_FOTOS);
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let c = fila.shift(); c; c = fila.shift()) {
      const { data } = await db.storage.from("fotos").download(c);
      if (data) fotos.set(c, await sharp(Buffer.from(await data.arrayBuffer())).resize(520, 390, { fit: "cover" }).jpeg({ quality: 68 }).toBuffer());
    }
  }));
  const avisos = [
    ((ra.count ?? 0) > LIMITE_REGISTROS || (rr.count ?? 0) > LIMITE_REGISTROS) && `Estão listados os ${LIMITE_REGISTROS} registros mais recentes de cada tipo. Os indicadores consideram todos. Para ver os demais, reduza o período.`,
    todas.length > fotos.size && `Foram incluídas ${fotos.size} de ${todas.length} fotografias. As demais estão no aplicativo.`,
  ].filter((x): x is string => !!x);
  return {
    pedido: p, atos: ra.data, reconhecimentos: rr.data, indicadores, anterior, mesAnterior, fotos, avisos,
    empresa: empresa?.data ?? null, obra: obra?.data ?? null,
    periodo: p.mes ? mesLongo(p.mes) : `${dataPura(p.inicio)} a ${dataPura(p.fim)}`,
    titulo: p.mes ? "Desempenho mensal de segurança" : "Relatório de segurança",
    geradoEm: new Date(),
  };
}
export type DadosRelatorio = Awaited<ReturnType<typeof montarDados>>;

export function linhasDoResumo(d: DadosRelatorio): [string, string | number, string | number | null][] {
  const dias = (v: number | null) => (v === null ? "—" : String(v).replace(".", ","));
  const l = (nome: string, k: keyof Indicadores): [string, number, number | null] => [nome, d.indicadores[k] as number, d.anterior ? (d.anterior[k] as number) : null];
  return [
    l("Atos inseguros registrados", "atos"), l("Atitudes seguras reconhecidas", "atitudes"), l("Riscos críticos em aberto", "criticos_abertos"),
    l("Aguardando análise", "aguardando_analise"), l("Ações corretivas pendentes", "acoes_pendentes"), l("Ações corretivas atrasadas", "acoes_atrasadas"), l("Ações corretivas concluídas", "acoes_concluidas"),
    ["Tempo médio de tratativa (dias)", dias(d.indicadores.dias_tratativa), d.anterior ? dias(d.anterior.dias_tratativa) : null],
    l("Pessoas que registraram", "participantes"),
  ];
}
