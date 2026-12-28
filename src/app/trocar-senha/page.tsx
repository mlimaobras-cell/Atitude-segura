import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Capa } from "@/components/capa";
import { BotaoEnviar, Formulario } from "@/components/formulario";
import { buscarUsuario } from "@/lib/sessao";
import { trocarSenha } from "./acoes";

export const metadata: Metadata = { title: "Criar senha" };

export default async function Pagina() {
  const u = await buscarUsuario();
  if (!u) redirect("/entrar");
  return (
    <Capa titulo="Crie a sua senha">
      <p className="mb-5 text-slate-600">{u.deve_trocar_senha ? `Olá, ${u.nome.split(" ")[0]}. A senha atual é provisória. ` : ""}Escolha uma senha só sua, com pelo menos 8 caracteres. Não use a matrícula nem compartilhe com colegas.</p>
      <Formulario acao={trocarSenha}>
        <input type="hidden" name="username" autoComplete="username" value={u.usuario} readOnly />
        <div><label className="rotulo" htmlFor="senha">Nova senha</label><input id="senha" name="senha" type="password" className="campo" minLength={8} maxLength={72} autoComplete="new-password" required /></div>
        <div><label className="rotulo" htmlFor="repetir">Repita a senha</label><input id="repetir" name="repetir" type="password" className="campo" minLength={8} maxLength={72} autoComplete="new-password" required /></div>
        <BotaoEnviar>Salvar senha</BotaoEnviar>
      </Formulario>
    </Capa>
  );
}
