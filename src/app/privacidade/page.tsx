import type { Metadata } from "next";
import { TextoPrivacidade } from "@/components/aviso-privacidade";
import { Titulo } from "@/components/ui";
import { buscarUsuario } from "@/lib/sessao";

export const metadata: Metadata = { title: "Aviso de privacidade" };

export default async function Pagina() {
  const u = await buscarUsuario();
  return <main className="mx-auto max-w-2xl p-5 pb-16"><Titulo voltar={u ? "/perfil" : "/entrar"}>Aviso de privacidade</Titulo><div className="cartao"><TextoPrivacidade contato={u?.empresas?.contato_privacidade} /></div></main>;
}
