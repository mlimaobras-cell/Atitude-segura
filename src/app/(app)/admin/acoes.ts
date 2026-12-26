"use server";
import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { USUARIO_VALIDO, emailDoUsuario } from "@/lib/dominio";
import { mensagemDeErro, type Resultado } from "@/lib/erros";
import { buscarUsuario } from "@/lib/sessao";
import { clienteServidor, clienteUsuario } from "@/lib/supabase/servidor";

const t = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const nulo = (v: string) => (v || null) as string; // os tipos gerados não aceitam null em parâmetros, mas o banco sim
const id = z.uuid();

export async function salvarEmpresa(empresa: string | null, f: FormData): Promise<Resultado> {
  const cnpj = t(f, "cnpj").toUpperCase().replace(/[^0-9A-Z]/g, "");
  if (cnpj && !/^[0-9A-Z]{12}\d{2}$/.test(cnpj)) return { erro: "O CNPJ precisa ter 14 caracteres." };
  const db = await clienteUsuario();
  const { error } = await db.rpc("salvar_empresa", {
    p_id: empresa as string, p_nome: t(f, "nome"), p_cnpj: cnpj, p_permite_anonimo: f.get("permite_anonimo") === "sim",
    p_dias_alerta: Number(t(f, "dias_alerta") || 2), p_contato_privacidade: t(f, "contato_privacidade"), p_ativo: f.get("ativo") !== "nao",
  });
  if (error) return { erro: mensagemDeErro(error) };
  revalidatePath("/admin", "layout");
  redirect("/admin/empresas");
}

export async function salvarObra(obra: string | null, f: FormData): Promise<Resultado> {
  const db = await clienteUsuario();
  const { error } = await db.rpc("salvar_obra", {
    p_id: obra as string, p_empresa: t(f, "empresa"), p_nome: t(f, "nome"), p_cidade: t(f, "cidade"),
    p_contato_nome: t(f, "contato_nome"), p_contato_telefone: t(f, "contato_telefone"), p_ativo: f.get("ativo") !== "nao",
  });
  if (error) return { erro: mensagemDeErro(error) };
  revalidatePath("/admin", "layout");
  redirect("/admin/obras");
}

// Sem letras e números que se confundem (0/O, 1/l), porque a senha costuma ser ditada ou anotada.
const LETRAS = "abcdefghjkmnpqrstuvwxyz23456789";
const senhaProvisoria = () => Array.from({ length: 10 }, () => LETRAS[randomInt(LETRAS.length)]).join("");
export type ResultadoUsuario = Resultado & { usuario?: string; senha?: string };

async function exigirAdmin() {
  const u = await buscarUsuario();
  return u?.perfil === "admin" ? u : null;
}

function dadosDoUsuario(f: FormData) {
  return {
    p_nome: t(f, "nome"), p_matricula: t(f, "matricula"), p_funcao: t(f, "funcao"), p_perfil: t(f, "perfil"),
    p_admin_geral: f.get("admin_geral") === "sim", p_empresa: nulo(t(f, "empresa")), p_obra: nulo(t(f, "obra")),
    p_obras_geridas: f.getAll("obras_geridas").map(String), p_ativo: f.get("ativo") !== "nao",
  };
}

export async function criarUsuario(f: FormData): Promise<ResultadoUsuario> {
  if (!(await exigirAdmin())) return { erro: "Apenas administradores cadastram usuários." };
  const usuario = t(f, "usuario").toLowerCase();
  if (!USUARIO_VALIDO.test(usuario)) return { erro: "O usuário deve ter 3 a 40 letras sem acento, números, ponto ou traço." };
  const servidor = clienteServidor();
  const senha = senhaProvisoria();
  const { data, error } = await servidor.auth.admin.createUser({ email: emailDoUsuario(usuario), password: senha, email_confirm: true });
  if (error) return { erro: error.code === "email_exists" ? "Este nome de usuário já existe. Escolha outro." : "Não foi possível criar o login. Tente novamente." };
  // Quem decide se este administrador pode criar este perfil é o banco, com a identidade dele.
  const db = await clienteUsuario();
  const r = await db.rpc("salvar_usuario", { p_id: data.user.id, p_usuario: usuario, ...dadosDoUsuario(f) });
  if (r.error) {
    await servidor.auth.admin.deleteUser(data.user.id);
    return { erro: mensagemDeErro(r.error) };
  }
  revalidatePath("/admin/usuarios");
  return { ok: true, usuario, senha };
}

export async function editarUsuario(alvo: string, f: FormData): Promise<Resultado> {
  if (!id.safeParse(alvo).success) return { erro: "Usuário inválido." };
  const db = await clienteUsuario();
  const dados = dadosDoUsuario(f);
  const { error } = await db.rpc("salvar_usuario", { p_id: alvo, p_usuario: "", ...dados });
  if (error) return { erro: mensagemDeErro(error) };
  // O banco já corta o acesso de quem está inativo; o bloqueio no login é uma segunda barreira.
  const eu = await buscarUsuario();
  if (eu?.id !== alvo) await clienteServidor().auth.admin.updateUserById(alvo, { ban_duration: dados.p_ativo ? "none" : "876000h" });
  revalidatePath("/admin/usuarios", "layout");
  return { ok: true };
}

export async function redefinirSenha(alvo: string): Promise<ResultadoUsuario> {
  if (!(await exigirAdmin()) || !id.safeParse(alvo).success) return { erro: "Acesso não autorizado." };
  const db = await clienteUsuario();
  const { data: pode } = await db.rpc("posso_administrar_usuario", { p_id: alvo });
  if (!pode) return { erro: "Você não pode redefinir a senha deste usuário." };
  const senha = senhaProvisoria();
  const { error } = await clienteServidor().auth.admin.updateUserById(alvo, { password: senha });
  if (error) return { erro: "Não foi possível redefinir a senha." };
  const marca = await db.rpc("senha_provisoria_definida", { p_id: alvo });
  if (marca.error) return { erro: mensagemDeErro(marca.error) };
  return { ok: true, senha };
}
