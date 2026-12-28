import type { Metadata } from "next";
import Link from "next/link";
import { AtivarPush } from "@/components/ativar-push";
import { BotaoSair } from "@/components/botao-sair";
import { Titulo } from "@/components/ui";
import { PERFIS } from "@/lib/dominio";
import { exigirUsuario } from "@/lib/sessao";

export const metadata: Metadata = { title: "Perfil" };

export default async function Pagina() {
  const u = await exigirUsuario();
  const dados = [["Nome", u.nome], ["Usuário", u.usuario], ["Matrícula", u.matricula], ["Função", u.funcao], ["Empresa", u.empresas?.nome], ["Obra", u.obras?.nome], ["Acesso", PERFIS[u.perfil]]];
  return (
    <div className="mx-auto max-w-xl">
      <Titulo>Perfil</Titulo>
      <dl className="cartao divide-y divide-slate-200 py-1 sm:py-1">
        {dados.map(([n, v]) => <div key={n} className="flex justify-between gap-4 py-3"><dt className="text-slate-600">{n}</dt><dd className="text-right font-medium">{v || "—"}</dd></div>)}
      </dl>
      <p className="mt-2 text-sm text-slate-600">Algum dado errado? Peça a correção à Segurança do Trabalho.</p>
      <div className="mt-5 flex flex-col gap-3">
        <AtivarPush />
        <Link href="/trocar-senha" className="botao-claro">Trocar senha</Link>
        <Link href="/privacidade" className="botao-claro">Aviso de privacidade</Link>
        <BotaoSair />
      </div>
    </div>
  );
}
