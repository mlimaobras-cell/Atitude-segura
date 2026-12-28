import type { NextRequest } from "next/server";
import { MES_VALIDO, intervaloDoMes } from "@/lib/datas";
import { FILTRO_CATEGORIA_ATITUDE, FILTRO_CATEGORIA_ATO } from "@/lib/dominio";
import { lerParametros } from "@/lib/parametros";
import { montarDados } from "@/lib/relatorios/dados";
import { gerarExcel } from "@/lib/relatorios/excel";
import { OCULTAVEIS, type Ocultavel } from "@/lib/relatorios/ocultar";
import { gerarPdf } from "@/lib/relatorios/pdf";
import { buscarUsuario } from "@/lib/sessao";
import { clienteUsuario } from "@/lib/supabase/servidor";

export const maxDuration = 120;
const recusar = (texto: string, status = 400) => new Response(texto, { status, headers: { "content-type": "text/plain; charset=utf-8" } });

export async function GET(request: NextRequest) {
  const u = await buscarUsuario();
  if (!u || u.perfil === "colaborador") return recusar("Você não tem acesso a relatórios.", 403);
  const p = lerParametros(Object.fromEntries(request.nextUrl.searchParams));
  const tipo = p.de("tipo", { mensal: 0, periodo: 0, externo: 0 }) ?? "periodo";
  const formato = p.txt("formato") === "xlsx" ? "xlsx" : "pdf";
  const obra = p.id("obra");
  let inicio = p.data("inicio"), fim = p.data("fim"), mes: string | undefined;
  if (tipo === "mensal") {
    mes = p.txt("mes");
    if (!mes || !MES_VALIDO.test(mes) || !obra) return recusar("Escolha a obra e o mês.");
    ({ inicio, fim } = intervaloDoMes(mes));
  }
  if (!inicio || !fim) return recusar("Informe o período.");
  if (inicio > fim) return recusar("A data inicial deve ser anterior à final.");
  const db = await clienteUsuario();
  // Quem só vê uma empresa não a escolhe na tela, mas o relatório deve trazer o nome dela.
  const visiveis = (await db.from("empresas").select("id").limit(2)).data ?? [];
  const empresa = obra ? (await db.from("obras").select("empresa_id").eq("id", obra).maybeSingle()).data?.empresa_id : (p.id("empresa") ?? (visiveis.length === 1 ? visiveis[0].id : undefined));
  if (obra && !empresa) return recusar("Obra não encontrada.", 404);

  const dados = await montarDados({
    tipo, empresa, obra, inicio, fim, mes,
    outra: tipo === "periodo" ? p.txt("outra") : undefined,
    categoria: tipo === "externo" ? p.de("categoria", { ...FILTRO_CATEGORIA_ATO, ...FILTRO_CATEGORIA_ATITUDE }) : undefined,
    ocultar: tipo === "externo" ? request.nextUrl.searchParams.getAll("ocultar").filter((o): o is Ocultavel => Object.hasOwn(OCULTAVEIS, o)) : [],
  });
  const arquivo = formato === "pdf" ? await gerarPdf(dados) : await gerarExcel(dados);
  const nome = `atitude-segura-${tipo === "externo" ? "auditoria-" : ""}${mes ?? `${inicio}-a-${fim}`}.${formato}`;
  // Enviado em partes: algumas hospedagens limitam respostas inteiras a cerca de 4,5 MB.
  const PARTE = 256 * 1024;
  let i = 0;
  const corpo = new ReadableStream<Uint8Array>({
    pull(c) {
      if (i >= arquivo.length) return c.close();
      c.enqueue(new Uint8Array(arquivo.subarray(i, i + PARTE)));
      i += PARTE;
    },
  });
  return new Response(corpo, {
    headers: {
      "content-type": formato === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "content-disposition": `attachment; filename="${nome}"`,
      "x-nome-arquivo": nome,
      "cache-control": "private, no-store",
    },
  });
}
