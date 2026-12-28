import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Capa } from "@/components/capa";
import { Aviso } from "@/components/ui";
import { buscarUsuario } from "@/lib/sessao";
import { clienteServidor } from "@/lib/supabase/servidor";
import { FormEntrar } from "./form";

export const metadata: Metadata = { title: "Entrar" };

export default async function Pagina({ searchParams }: PageProps<"/entrar">) {
  const { voltar, motivo } = await searchParams;
  const { data: instalado, error } = await clienteServidor().rpc("instalado");
  if (error) redirect("/configuracao");
  if (!instalado) redirect("/instalacao");
  if (await buscarUsuario()) redirect("/");
  // Só caminhos internos: impede que um link leve a outro site depois do login.
  const destino = typeof voltar === "string" && /^\/[a-z]/.test(voltar) ? voltar : "/";
  return (
    <Capa titulo="Entrar">
      {motivo === "sessao" && <div className="mb-4"><Aviso>Entre novamente para continuar. Se o problema persistir, seu acesso pode estar desativado: fale com a Segurança do Trabalho.</Aviso></div>}
      <FormEntrar destino={destino} />
      <p className="mt-6 text-sm text-slate-600">Primeiro acesso ou esqueceu a senha? Peça uma senha provisória à Segurança do Trabalho da sua obra.</p>
      <Link href="/privacidade" className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-marinho-600 underline">Aviso de privacidade</Link>
    </Capa>
  );
}
