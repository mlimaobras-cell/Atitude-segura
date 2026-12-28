"use server";
import { createHash, timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import { USUARIO_VALIDO, emailDoUsuario } from "@/lib/dominio";
import { mensagemDeErro, type Resultado } from "@/lib/erros";
import { clienteServidor } from "@/lib/supabase/servidor";

const esquema = z.object({
  codigo: z.string(),
  empresa: z.string().trim().min(2).max(120),
  obra: z.string().trim().min(2).max(120),
  nome: z.string().trim().min(3).max(120),
  usuario: z.string().trim().toLowerCase().regex(USUARIO_VALIDO),
  senha: z.string().min(10).max(72),
});
const resumo = (t: string) => createHash("sha256").update(t).digest();

export async function instalar(f: FormData): Promise<Resultado> {
  const esperado = process.env.CODIGO_INSTALACAO;
  if (!esperado || !timingSafeEqual(resumo(String(f.get("codigo"))), resumo(esperado))) return { erro: "Código de instalação incorreto." };
  const r = esquema.safeParse(Object.fromEntries(f));
  if (!r.success) return { erro: "Confira os campos. O usuário deve ter 3 a 40 letras minúsculas, números, ponto ou traço, sem acentos." };
  const d = r.data;
  const db = clienteServidor();
  if ((await db.rpc("instalado")).data) redirect("/entrar");
  const { data, error } = await db.auth.admin.createUser({ email: emailDoUsuario(d.usuario), password: d.senha, email_confirm: true });
  if (error) return { erro: "Não foi possível criar o login. Tente outro nome de usuário." };
  const res = await db.rpc("instalar", { p_id: data.user.id, p_usuario: d.usuario, p_nome: d.nome, p_empresa: d.empresa, p_obra: d.obra });
  if (res.error) {
    await db.auth.admin.deleteUser(data.user.id);
    return { erro: mensagemDeErro(res.error) };
  }
  redirect("/entrar");
}
