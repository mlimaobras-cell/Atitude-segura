import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { VERSAO_TERMO, type Perfil } from "./dominio";
import { clienteUsuario } from "./supabase/servidor";

export const buscarUsuario = cache(async () => {
  const db = await clienteUsuario();
  const { data } = await db.auth.getClaims();
  if (!data?.claims) return null;
  const { data: u } = await db
    .from("usuarios")
    .select("*, empresas(nome, permite_anonimo, contato_privacidade), obras!usuarios_obra_id_empresa_id_fkey(nome)").throwOnError()
    .eq("id", data.claims.sub)
    .maybeSingle();
  return u && u.ativo ? { ...u, perfil: u.perfil as Perfil } : null;
});

/** Exige login ativo e primeiros passos concluídos (senha própria e aviso de privacidade). */
export async function exigirUsuario() {
  const u = await buscarUsuario();
  if (!u) redirect("/entrar?motivo=sessao");
  if (u.deve_trocar_senha) redirect("/trocar-senha");
  if (u.termo_versao !== VERSAO_TERMO) redirect("/termo");
  return u;
}

export async function exigirPerfil(...perfis: Perfil[]) {
  const u = await exigirUsuario();
  if (!perfis.includes(u.perfil)) redirect("/");
  return u;
}
