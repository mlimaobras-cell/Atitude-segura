"use server";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { mensagemDeErro, type Resultado } from "@/lib/erros";
import { arquivosDoFormulario, salvarFotos } from "@/lib/fotos";
import { enviarPushPendentes } from "@/lib/push";
import { buscarUsuario } from "@/lib/sessao";
import { clienteUsuario } from "@/lib/supabase/servidor";

const t = (f: FormData, k: string) => String(f.get(k) ?? "").trim() || undefined;

async function anexarEvidencias(ato: string, f: FormData): Promise<string | null> {
  const fotos = arquivosDoFormulario(f);
  if (!fotos.length) return null;
  const db = await clienteUsuario();
  const [u, { data: pode }] = await Promise.all([buscarUsuario(), db.rpc("pode_enviar_evidencia", { p_ato: ato })]);
  if (!u || !pode) return "Fotos da correção só podem ser anexadas com a ação definida ou em andamento.";
  const salvas = await salvarFotos(fotos, { ato, tipo: "evidencia", ator: u.id });
  return salvas < fotos.length ? "Uma ou mais fotos não puderam ser enviadas (limite de 6 por registro). Nada mais foi alterado." : null;
}

export async function tratar(ato: string, f: FormData): Promise<Resultado> {
  const erroFoto = await anexarEvidencias(ato, f);
  if (erroFoto) return { erro: erroFoto };
  const db = await clienteUsuario();
  const { error } = await db.rpc("tratar_ato", {
    p_ato: ato,
    p_status: t(f, "status")!,
    p_classificacao: t(f, "classificacao"),
    p_responsavel: t(f, "responsavel"),
    p_prazo: t(f, "prazo"),
    p_acao: t(f, "acao"),
    p_exige_evidencia: f.get("exige_evidencia") === "sim",
    p_comentario: t(f, "comentario"),
    p_outra_empresa: t(f, "outra_empresa"),
  });
  revalidatePath(`/atos/${ato}`);
  if (error) return { erro: mensagemDeErro(error) };
  after(enviarPushPendentes);
  return { ok: true };
}

export async function andamento(ato: string, f: FormData): Promise<Resultado> {
  const erroFoto = await anexarEvidencias(ato, f);
  if (erroFoto) return { erro: erroFoto };
  const db = await clienteUsuario();
  const { error } = await db.rpc("atualizar_andamento", { p_ato: ato, p_status: t(f, "status")!, p_comentario: t(f, "comentario") });
  revalidatePath(`/atos/${ato}`);
  if (error) return { erro: mensagemDeErro(error) };
  after(enviarPushPendentes);
  return { ok: true };
}
