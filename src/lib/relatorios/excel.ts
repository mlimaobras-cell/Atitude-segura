import "server-only";
import ExcelJS from "exceljs";
import { dataHora, mesCurto, mesLongo } from "../datas";
import { CATEGORIAS_ATITUDE, CATEGORIAS_ATO, RISCOS, STATUS_ATO, STATUS_RECONHECIMENTO, rotulo } from "../dominio";
import { linhasDoResumo, type DadosRelatorio } from "./dados";

const MARINHO = "FF0B2545";

function tabela(aba: ExcelJS.Worksheet, colunas: [string, number][], linhas: ExcelJS.CellValue[][]) {
  aba.columns = colunas.map(([, width]) => ({ width }));
  const topo = aba.addRow(colunas.map(([n]) => n));
  topo.font = { bold: true, color: { argb: "FFFFFFFF" } };
  topo.eachCell((c) => { c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: MARINHO } }; });
  linhas.forEach((l) => { aba.addRow(l).alignment = { vertical: "top", wrapText: true }; });
  aba.views = [{ state: "frozen", ySplit: 1 }];
  aba.autoFilter = { from: { row: 1, column: 1 }, to: { row: Math.max(1, linhas.length + 1), column: colunas.length } };
}
/** Data como data de verdade (e não texto), no horário de Brasília, para poder ordenar e filtrar. */
const local = (v: string | null) => (v ? new Date(new Date(v).getTime() - 3 * 3600_000) : null);
const pura = (v: string | null) => (v ? new Date(`${v}T00:00:00Z`) : null);

export async function gerarExcel(d: DadosRelatorio): Promise<Buffer> {
  const w = new ExcelJS.Workbook();
  w.creator = "Atitude Segura";
  const r = w.addWorksheet("Resumo");
  r.columns = [{ width: 38 }, { width: 24 }, { width: 24 }];
  r.addRow([d.titulo]).font = { bold: true, size: 16, color: { argb: MARINHO } };
  r.addRows([["Período", d.periodo], ["Empresa", d.empresa?.nome ?? "Todas as empresas visíveis"], ["Obra", d.obra?.nome ?? "Todas as obras visíveis"], ["Gerado em", dataHora(d.geradoEm)], ...d.avisos.map((a) => [a]), []]);
  if (d.recorte.length) { r.addRow(["Alcance deste relatório"]).font = { bold: true }; r.addRows([...d.recorte.map((x) => [x]), []]); }
  /** Colunas de contagem só do que faz parte do relatório; zero onde houve filtro seria enganoso. */
  const pares = (nome: string, itens: { nome: string; atos: number; atitudes: number }[]) => bloco([[nome, ...(d.mostra.atos ? ["Atos inseguros"] : []), ...(d.mostra.atitudes ? ["Atitudes seguras"] : [])], ...itens.map((o) => [o.nome, ...(d.mostra.atos ? [o.atos] : []), ...(d.mostra.atitudes ? [o.atitudes] : [])])]);
  const bloco = (linhas: ExcelJS.CellValue[][]) => { r.addRow(linhas[0]).font = { bold: true }; r.addRows(linhas.slice(1)); r.addRow([]); };
  bloco([["Indicador", d.anterior ? mesLongo(d.pedido.mes!) : "Período", ...(d.anterior ? [mesLongo(d.mesAnterior)] : [])], ...linhasDoResumo(d).map(([n, v, a]) => (d.anterior ? [n, v, a] : [n, v]))]);
  if (d.mostra.atos) bloco([["Riscos mais frequentes", "Total"], ...d.indicadores.categorias_ato.map((c) => [rotulo(CATEGORIAS_ATO, c.categoria), c.n])]);
  if (d.mostra.atitudes) bloco([["Atitudes mais reconhecidas", "Total"], ...d.indicadores.categorias_atitude.map((c) => [rotulo(CATEGORIAS_ATITUDE, c.categoria), c.n])]);
  pares("Mês", d.indicadores.mensal.map((m) => ({ ...m, nome: mesCurto(m.mes) })));
  pares("Obra", d.indicadores.por_obra);
  if (d.indicadores.por_outra_empresa.length) pares("Outra empresa envolvida", d.indicadores.por_outra_empresa);

  if (d.mostra.atos) {
    const a = w.addWorksheet("Atos inseguros");
    tabela(a, [["Número", 17], ["Data e hora", 17], ["Obra", 24], ["Local", 24], ["Categoria", 26], ["Descrição", 50], ["Consequência possível", 26], ["Grave e iminente", 12], ["Risco", 12], ["Status", 22], ["Responsável", 24], ["Prazo", 13], ["Ação corretiva", 44], ["Concluído em", 17], ["Outra empresa", 24], ["Fotos", 8]],
      d.atos.map((x) => [x.numero, local(x.criado_em), x.obras?.nome, x.local, rotulo(CATEGORIAS_ATO, x.categoria), x.descricao, x.consequencia, x.risco_iminente ? "Sim" : "Não", x.classificacao ? rotulo(RISCOS, x.classificacao) : "", rotulo(STATUS_ATO, x.status), x.responsavel_nome, pura(x.prazo), x.acao_corretiva, local(x.concluido_em), x.outra_empresa, x.fotos.length]));
    [2, 14].forEach((c) => (a.getColumn(c).numFmt = "dd/mm/yyyy hh:mm"));
    a.getColumn(12).numFmt = "dd/mm/yyyy";
  }
  if (d.mostra.atitudes) {
    const t = w.addWorksheet("Atitudes seguras");
    tabela(t, [["Número", 17], ["Data e hora", 17], ["Obra", 24], ["Local", 24], ["Reconhecido", 28], ["Função", 20], ["Categoria", 30], ["Descrição", 50], ["Status", 20], ["Outra empresa", 24], ["Fotos", 8]],
      d.reconhecimentos.map((x) => [x.numero, local(x.criado_em), x.obras?.nome, x.local, x.reconhecido_nome, x.reconhecido_funcao, rotulo(CATEGORIAS_ATITUDE, x.categoria), x.descricao, rotulo(STATUS_RECONHECIMENTO, x.status), x.outra_empresa, x.fotos.length]));
    t.getColumn(2).numFmt = "dd/mm/yyyy hh:mm";
  }

  const itens = [...d.atos.flatMap((x) => x.fotos.map((f) => ({ n: x.numero, tipo: f.tipo === "evidencia" ? "Após a correção" : "Situação encontrada", c: f.caminho }))), ...d.reconhecimentos.flatMap((x) => x.fotos.map((f) => ({ n: x.numero, tipo: "Atitude segura", c: f.caminho })))].filter((x) => d.fotos.has(x.c));
  if (itens.length) {
    const f = w.addWorksheet("Fotografias");
    tabela(f, [["Número", 17], ["Tipo", 22], ["Foto", 38]], itens.map((x) => [x.n, x.tipo, ""]));
    itens.forEach((x, k) => {
      f.getRow(k + 2).height = 154;
      const id = w.addImage({ buffer: d.fotos.get(x.c)! as unknown as ExcelJS.Buffer, extension: "jpeg" });
      f.addImage(id, { tl: { col: 2, row: k + 1 }, ext: { width: 260, height: 195 } });
    });
  }
  return Buffer.from(await w.xlsx.writeBuffer());
}
