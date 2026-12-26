import "server-only";
import { Document, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { data, dataHora, dataPura, mesCurto, mesLongo } from "../datas";
import { CATEGORIAS_ATITUDE, CATEGORIAS_ATO, RISCOS, STATUS_ATO, STATUS_RECONHECIMENTO, rotulo } from "../dominio";
import { linhasDoResumo, type DadosRelatorio } from "./dados";

const MARINHO = "#0B2545", LARANJA = "#E8710A", VERDE = "#0B6B45", CINZA = "#475569", LINHA = "#CBD5E1";
const s = StyleSheet.create({
  pagina: { paddingTop: 36, paddingBottom: 48, paddingHorizontal: 36, fontSize: 9.5, color: "#1e293b" }, // lineHeight aqui faz o rodapé fixo desaparecer (react-pdf 4.9)
  topo: { backgroundColor: MARINHO, marginHorizontal: -36, marginTop: -36, padding: 36, paddingVertical: 24, color: "#fff" },
  faixa: { height: 4, backgroundColor: LARANJA, marginHorizontal: -36, marginBottom: 16 },
  h1: { fontSize: 20, fontFamily: "Helvetica-Bold", lineHeight: 1.2 },
  h2: { fontSize: 13, fontFamily: "Helvetica-Bold", color: MARINHO, marginTop: 16, marginBottom: 6 },
  negrito: { fontFamily: "Helvetica-Bold" },
  // Com lineHeight, repita fontSize: sem ele, a altura é calculada sobre o padrão de 18 pt.
  linha: { fontSize: 9.5, flexDirection: "row", borderBottomWidth: 0.5, borderColor: LINHA, paddingVertical: 4, lineHeight: 1.3 },
  cartao: { fontSize: 9.5, borderWidth: 0.75, borderColor: LINHA, borderRadius: 4, padding: 9, marginBottom: 8, lineHeight: 1.35 },
  rodape: { position: "absolute", bottom: 22, left: 36, right: 36, flexDirection: "row", justifyContent: "space-between", fontSize: 8, color: CINZA },
});
/** A fonte padrão do PDF não tem emojis nem símbolos raros; eles sairiam como caracteres trocados. */
const t = (v: string | null | undefined) => (v ?? "—").normalize("NFC").replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/[^\n\x20-\x7E\u00A0-\u00FF\u2013\u2014\u2022\u2026]/gu, "");

function Barras({ dados, cor }: { dados: [string, number][]; cor: string }) {
  const maior = Math.max(...dados.map((d) => d[1]), 1);
  return <View>{dados.slice(0, 8).map(([n, v]) => (
    <View key={n} style={{ marginBottom: 5 }} wrap={false}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}><Text>{t(n)}</Text><Text style={s.negrito}>{v}</Text></View>
      <View style={{ height: 6, backgroundColor: "#F1F5F9" }}><View style={{ height: 6, width: `${(v / maior) * 100}%`, backgroundColor: cor }} /></View>
    </View>
  ))}</View>;
}
function Fotos({ d, caminhos, legenda }: { d: DadosRelatorio; caminhos: string[]; legenda: string }) {
  const lista = caminhos.filter((c) => d.fotos.has(c)).slice(0, 3);
  if (!lista.length) return null;
  return <View style={{ marginTop: 6 }} wrap={false}><Text style={{ fontSize: 8, color: CINZA, marginBottom: 2 }}>{legenda}</Text>
    {/* eslint-disable-next-line jsx-a11y/alt-text */}
    <View style={{ flexDirection: "row", gap: 6 }}>{lista.map((c) => <Image key={c} src={{ data: d.fotos.get(c)!, format: "jpg" }} style={{ width: 160, height: 120, borderRadius: 3 }} />)}</View></View>;
}
const FotosOmitidas = ({ d, n }: { d: DadosRelatorio; n: number }) => (n > 0 && d.pedido.ocultar.includes("fotos") ? <Text style={{ fontSize: 8, color: CINZA, marginTop: 4 }}>{n === 1 ? "1 fotografia omitida" : `${n} fotografias omitidas`}</Text> : null);
/** Só conta o que faz parte do relatório; mostrar zero onde houve filtro seria enganoso. */
const totais = (d: DadosRelatorio, x: { atos: number; atitudes: number }) => [d.mostra.atos && `Atos inseguros: ${x.atos}`, d.mostra.atitudes && `Atitudes seguras: ${x.atitudes}`].filter(Boolean).join("     ");
/** Cartões curtos não são cortados entre páginas; os muito longos precisam poder quebrar. */
const longo = (...v: (string | null)[]) => v.join("").length > 1200;
const Par = ({ n, v }: { n: string; v: string }) => <Text><Text style={{ color: CINZA }}>{n}: </Text>{t(v)}</Text>;

function Relatorio({ d }: { d: DadosRelatorio }) {
  const i = d.indicadores;
  const comparado = !!d.anterior;
  return (
    <Document title={`${d.titulo} - ${d.periodo}`} author="Atitude Segura" language="pt-BR">
      <Page size="A4" style={s.pagina}>
        <View style={s.topo}>
          <Text style={{ fontSize: 9, marginBottom: 6 }}>ATITUDE SEGURA</Text>
          <Text style={s.h1}>{d.titulo}</Text>
          <Text style={{ fontSize: 12, marginTop: 2 }}>{d.periodo}</Text>
        </View>
        <View style={s.faixa} />
        <View style={{ flexDirection: "row", gap: 24 }}>
          <View style={{ flex: 1 }}><Par n="Empresa" v={d.empresa ? d.empresa.nome : "Todas as empresas visíveis"} />{d.empresa?.cnpj ? <Par n="CNPJ" v={d.empresa.cnpj.replace(/^(.{2})(.{3})(.{3})(.{4})(.{2})$/, "$1.$2.$3/$4-$5")} /> : null}</View>
          <View style={{ flex: 1 }}><Par n="Obra" v={d.obra ? [d.obra.nome, d.obra.cidade].filter(Boolean).join(", ") : "Todas as obras visíveis"} /><Par n="Gerado em" v={dataHora(d.geradoEm)} /></View>
        </View>
        {d.avisos.map((a) => <Text key={a} style={{ marginTop: 8, padding: 6, backgroundColor: "#FEF4EA" }}>{a}</Text>)}
        {d.recorte.length > 0 && <View style={{ marginTop: 12, padding: 9, borderWidth: 0.75, borderColor: MARINHO, borderRadius: 4, fontSize: 9.5, lineHeight: 1.35 }} wrap={false}>
          <Text style={[s.negrito, { color: MARINHO, marginBottom: 3 }]}>Alcance deste relatório</Text>
          {d.recorte.map((x) => <Text key={x}>• {t(x)}</Text>)}
        </View>}
        <Text style={s.h2}>Indicadores</Text>
        <View style={s.linha}><Text style={[s.negrito, { flex: 3 }]}> </Text><Text style={[s.negrito, { flex: 1.3, textAlign: "right" }]}>{comparado ? mesLongo(d.pedido.mes!) : "Período"}</Text>{comparado && <Text style={[s.negrito, { flex: 1.3, textAlign: "right" }]}>{mesLongo(d.mesAnterior)}</Text>}</View>
        {linhasDoResumo(d).map(([n, v, a]) => <View key={n} style={s.linha}><Text style={{ flex: 3 }}>{n}</Text><Text style={[s.negrito, { flex: 1.3, textAlign: "right" }]}>{v}</Text>{comparado && <Text style={{ flex: 1.3, textAlign: "right" }}>{a}</Text>}</View>)}
        <Text style={{ fontSize: 8, color: CINZA, marginTop: 3 }}>Situação atual dos registros feitos em cada período.</Text>
        {(i.categorias_ato.length > 0 || i.categorias_atitude.length > 0) && (
          <View style={{ flexDirection: "row", gap: 24 }}>
            {d.mostra.atos && <View style={{ flex: 1 }}><Text style={s.h2}>Riscos mais frequentes</Text>{i.categorias_ato.length ? <Barras cor={LARANJA} dados={i.categorias_ato.map((c) => [rotulo(CATEGORIAS_ATO, c.categoria), c.n])} /> : <Text>Nenhum registro.</Text>}</View>}
            {d.mostra.atitudes && <View style={{ flex: 1 }}><Text style={s.h2}>Atitudes mais reconhecidas</Text>{i.categorias_atitude.length ? <Barras cor={VERDE} dados={i.categorias_atitude.map((c) => [rotulo(CATEGORIAS_ATITUDE, c.categoria), c.n])} /> : <Text>Nenhum registro.</Text>}</View>}
          </View>
        )}
        {i.mensal.length > 1 && <View wrap={false}><Text style={s.h2}>Evolução mensal</Text>{i.mensal.slice(-12).map((m) => <View key={m.mes} style={s.linha}><Text style={{ flex: 2 }}>{mesCurto(m.mes)}</Text><Text style={{ flex: 4 }}>{totais(d, m)}</Text></View>)}</View>}
        {!d.pedido.obra && i.por_obra.length > 1 && <View><Text style={s.h2}>Registros por obra</Text>{i.por_obra.map((o, k) => <View key={k} style={s.linha} wrap={false}><Text style={{ flex: 3 }}>{t(o.nome)}</Text><Text style={{ flex: 4 }}>{totais(d, o)}</Text></View>)}</View>}
        {i.por_outra_empresa.length > 0 && <View><Text style={s.h2}>Registros com outras empresas</Text>{i.por_outra_empresa.map((o) => <View key={o.nome} style={s.linha} wrap={false}><Text style={{ flex: 3 }}>{t(o.nome)}</Text><Text style={{ flex: 4 }}>{totais(d, o)}</Text></View>)}</View>}

        {d.mostra.atos && <Text style={s.h2} break={d.atos.length > 0}>Atos inseguros ({i.atos})</Text>}
        {d.mostra.atos && !d.atos.length && <Text>Nenhum ato inseguro registrado no período.</Text>}
        {d.atos.map((a) => (
          <View key={a.id} wrap={longo(a.descricao, a.acao_corretiva)} style={[s.cartao, { borderLeftWidth: 3, borderLeftColor: LARANJA }]}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }} minPresenceAhead={60}><Text style={s.negrito}>{a.numero} · {rotulo(CATEGORIAS_ATO, a.categoria)}</Text><Text style={s.negrito}>{rotulo(STATUS_ATO, a.status)}</Text></View>
            <Text style={{ color: CINZA }}>{dataHora(a.criado_em)} · {t(a.obras?.nome)} · {t(a.local)}</Text>
            <Text style={{ marginTop: 4 }}>{t(a.descricao)}</Text>
            {a.outra_empresa && <Par n="Outra empresa envolvida" v={a.outra_empresa} />}
            {a.consequencia && <Par n="Consequência possível" v={a.consequencia} />}
            <Par n="Risco" v={(a.classificacao ? rotulo(RISCOS, a.classificacao) : "Ainda não classificado") + (a.risco_iminente ? " (relatado como grave e iminente)" : "")} />
            {a.acao_corretiva && <Par n="Ação corretiva" v={a.acao_corretiva} />}
            {a.responsavel_nome && <Par n="Responsável" v={`${a.responsavel_nome}${a.prazo ? `, prazo ${dataPura(a.prazo)}` : ""}${a.concluido_em ? `, concluído em ${data(a.concluido_em)}` : ""}`} />}
            <Fotos d={d} caminhos={a.fotos.filter((f) => f.tipo === "registro").map((f) => f.caminho)} legenda="Situação encontrada" />
            <Fotos d={d} caminhos={a.fotos.filter((f) => f.tipo === "evidencia").map((f) => f.caminho)} legenda="Após a correção" />
            <FotosOmitidas d={d} n={a.fotos.length} />
          </View>
        ))}
        {d.mostra.atitudes && <Text style={s.h2}>Atitudes seguras ({i.atitudes})</Text>}
        {d.mostra.atitudes && !d.reconhecimentos.length && <Text>Nenhuma atitude segura registrada no período.</Text>}
        {d.reconhecimentos.map((r) => (
          <View key={r.id} wrap={longo(r.descricao)} style={[s.cartao, { borderLeftWidth: 3, borderLeftColor: VERDE }]}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }} minPresenceAhead={40}><Text style={s.negrito}>{r.numero} · {t(r.reconhecido_nome)}{r.reconhecido_funcao ? `, ${t(r.reconhecido_funcao)}` : ""}</Text><Text>{rotulo(STATUS_RECONHECIMENTO, r.status)}</Text></View>
            <Text style={{ color: CINZA }}>{data(r.criado_em)} · {t(r.obras?.nome)} · {rotulo(CATEGORIAS_ATITUDE, r.categoria)}</Text>
            <Text style={{ marginTop: 4 }}>{t(r.descricao)}</Text>
            {r.outra_empresa && <Par n="Outra empresa envolvida" v={r.outra_empresa} />}
            <Fotos d={d} caminhos={r.fotos.map((f) => f.caminho)} legenda="Foto" />
            <FotosOmitidas d={d} n={r.fotos.length} />
          </View>
        ))}
        <View style={s.rodape} fixed><Text>{d.pedido.tipo === "externo" ? "Atitude Segura · recorte: veja na primeira página o que foi filtrado e omitido" : "Atitude Segura · uso interno, contém dados protegidos pela LGPD"}</Text><Text render={({ pageNumber, totalPages }) => `${pageNumber} de ${totalPages}`} /></View>
      </Page>
    </Document>
  );
}
export const gerarPdf = (d: DadosRelatorio): Promise<Buffer> => renderToBuffer(<Relatorio d={d} />);
