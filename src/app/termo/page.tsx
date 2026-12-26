import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TextoPrivacidade } from "@/components/aviso-privacidade";
import { BotaoEnviar, Formulario } from "@/components/formulario";
import { Titulo } from "@/components/ui";
import { VERSAO_TERMO } from "@/lib/dominio";
import { buscarUsuario } from "@/lib/sessao";
import { clienteUsuario } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Aviso de privacidade" };

async function aceitar() {
  "use server";
  const db = await clienteUsuario();
  const { error } = await db.rpc("aceitar_termo", { p_versao: VERSAO_TERMO });
  if (error) return { erro: "Não foi possível salvar. Tente novamente." };
  redirect("/");
}

export default async function Pagina() {
  const u = await buscarUsuario();
  if (!u) redirect("/entrar");
  return (
    <main className="mx-auto max-w-2xl p-5 pb-32">
      <Titulo apoio="Leia antes de começar. Leva um minuto.">Como cuidamos dos seus dados</Titulo>
      <div className="cartao"><TextoPrivacidade contato={u.empresas?.contato_privacidade} /></div>
      <div className="fixed inset-x-0 bottom-0 border-t border-slate-300 bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <Formulario acao={aceitar} className="mx-auto max-w-2xl space-y-2"><BotaoEnviar>Li e estou ciente</BotaoEnviar></Formulario>
      </div>
    </main>
  );
}
