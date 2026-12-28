import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Capa } from "@/components/capa";
import { BotaoEnviar, Formulario } from "@/components/formulario";
import { Aviso } from "@/components/ui";
import { clienteServidor } from "@/lib/supabase/servidor";
import { instalar } from "./acoes";

export const metadata: Metadata = { title: "Primeira instalação" };
// Sem isto a tela seria gerada na publicação, com o estado do banco daquele momento.
export const dynamic = "force-dynamic";

export default async function Pagina() {
  const { data: instalado, error } = await clienteServidor().rpc("instalado");
  if (error) redirect("/configuracao");
  if (instalado) redirect("/entrar");
  if (!process.env.CODIGO_INSTALACAO) {
    return <Capa titulo="Primeira instalação"><Aviso tom="aviso">Falta definir a variável <b>CODIGO_INSTALACAO</b> na hospedagem. Veja o guia de publicação.</Aviso></Capa>;
  }
  return (
    <Capa titulo="Primeira instalação">
      <p className="mb-5 text-slate-600">Cadastre o administrador geral, a primeira empresa e a primeira obra. Esta tela deixa de existir depois disso.</p>
      <Formulario acao={instalar}>
        <div><label className="rotulo" htmlFor="codigo">Código de instalação</label><input id="codigo" name="codigo" type="password" className="campo" autoComplete="off" required /></div>
        <div><label className="rotulo" htmlFor="empresa">Empresa</label><input id="empresa" name="empresa" className="campo" minLength={2} maxLength={120} required /></div>
        <div><label className="rotulo" htmlFor="obra">Primeira obra</label><input id="obra" name="obra" className="campo" minLength={2} maxLength={120} required /></div>
        <div><label className="rotulo" htmlFor="nome">Seu nome completo</label><input id="nome" name="nome" className="campo" minLength={3} maxLength={120} autoComplete="name" required /></div>
        <div><label className="rotulo" htmlFor="usuario">Usuário para entrar</label><input id="usuario" name="usuario" className="campo" autoCapitalize="none" autoComplete="username" placeholder="ex.: maria.silva" required /></div>
        <div><label className="rotulo" htmlFor="senha">Senha (mínimo 10 caracteres)</label><input id="senha" name="senha" type="password" className="campo" minLength={10} autoComplete="new-password" required /></div>
        <BotaoEnviar>Instalar</BotaoEnviar>
      </Formulario>
    </Capa>
  );
}
