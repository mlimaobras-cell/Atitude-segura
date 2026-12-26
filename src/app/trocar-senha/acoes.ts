"use server";
import { redirect } from "next/navigation";
import type { Resultado } from "@/lib/erros";
import { buscarUsuario } from "@/lib/sessao";
import { clienteUsuario } from "@/lib/supabase/servidor";

export async function trocarSenha(f: FormData): Promise<Resultado> {
  const senha = String(f.get("senha") ?? "");
  if (senha.length < 8 || senha.length > 72) return { erro: "A senha precisa ter de 8 a 72 caracteres." };
  if (senha !== f.get("repetir")) return { erro: "As senhas não são iguais." };
  const u = await buscarUsuario();
  if (!u) redirect("/entrar");
  if (senha.toLowerCase().includes(u.usuario) || (u.matricula && senha === u.matricula)) return { erro: "A senha não pode conter o usuário nem a matrícula." };
  const db = await clienteUsuario();
  const { error } = await db.auth.updateUser({ password: senha });
  if (error) {
    if (error.code === "same_password") return { erro: "Escolha uma senha diferente da atual." };
    if (error.code === "reauthentication_needed") return { erro: "Saia, entre novamente e troque a senha em seguida." };
    if (error.code === "weak_password") return { erro: "Senha muito fraca. Misture letras e números." };
    return { erro: "Não foi possível trocar a senha. Tente novamente." };
  }
  await db.rpc("concluir_troca_senha");
  redirect("/");
}
