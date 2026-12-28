"use server";
import { after } from "next/server";
import { arquivosDoFormulario, salvarFotos } from "@/lib/fotos";
import { mensagemDeErro } from "@/lib/erros";
import { enviarPushPendentes } from "@/lib/push";
import { buscarUsuario } from "@/lib/sessao";
import { clienteUsuario } from "@/lib/supabase/servidor";
import type { PessoaOpcao } from "@/components/campos-registro";

export type Envio = { erro?: string; numero?: string; id?: string; fotosPerdidas?: number };
const t = (f: FormData, k: string) => String(f.get(k) ?? "").trim() || undefined;
const SESSAO = "Sua sessão terminou. Abra o aplicativo em outra aba, entre e envie de novo.";

export async function listarPessoas(obra: string): Promise<PessoaOpcao[]> {
  const db = await clienteUsuario();
  const { data } = await db.rpc("pessoas_da_obra", { p_obra: obra });
  return data ?? [];
}

// Em registro anônimo, nada nesta função pode gravar ou escrever em log quem está enviando.
export async function enviarAto(f: FormData): Promise<Envio> {
  if (!(await buscarUsuario())) return { erro: SESSAO };
  const db = await clienteUsuario();
  const { data, error } = await db.rpc("criar_ato_inseguro", {
    p_chave: t(f, "chave")!,
    p_obra: t(f, "obra")!,
    p_local: t(f, "local")!,
    p_categoria: t(f, "categoria")!,
    p_descricao: t(f, "descricao")!,
    p_consequencia: t(f, "consequencia"),
    p_envolvido_id: t(f, "envolvido_id"),
    p_envolvido_nome: t(f, "envolvido_nome"),
    p_risco_iminente: f.get("iminente") === "sim",
    p_anonimo: f.get("identificacao") === "anonimo",
    p_outra_empresa: t(f, "outra_empresa"),
  }).single();
  if (error) return { erro: mensagemDeErro(error) };
  const fotos = arquivosDoFormulario(f);
  const salvas = data.repetido ? fotos.length : await salvarFotos(fotos, { ato: data.id, tipo: "registro" });
  after(enviarPushPendentes);
  return { numero: data.numero, id: data.id, fotosPerdidas: fotos.length - salvas };
}

export async function enviarAtitude(f: FormData): Promise<Envio> {
  if (!(await buscarUsuario())) return { erro: SESSAO };
  const db = await clienteUsuario();
  const { data, error } = await db.rpc("criar_reconhecimento", {
    p_chave: t(f, "chave")!,
    p_obra: t(f, "obra")!,
    p_local: t(f, "local")!,
    p_categoria: t(f, "categoria")!,
    p_descricao: t(f, "descricao")!,
    p_reconhecido_id: t(f, "reconhecido_id"),
    p_reconhecido_nome: t(f, "reconhecido_nome"),
    p_reconhecido_funcao: t(f, "funcao"),
    p_outra_empresa: t(f, "outra_empresa"),
  }).single();
  if (error) return { erro: mensagemDeErro(error) };
  const fotos = arquivosDoFormulario(f);
  const salvas = data.repetido ? fotos.length : await salvarFotos(fotos, { reconhecimento: data.id, tipo: "registro" });
  after(enviarPushPendentes);
  return { numero: data.numero, id: data.id, fotosPerdidas: fotos.length - salvas };
}
