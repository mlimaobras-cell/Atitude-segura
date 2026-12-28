import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Capa } from "@/components/capa";
import { Aviso } from "@/components/ui";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Configuração pendente" };
export const dynamic = "force-dynamic";

export default async function Pagina() {
  const faltam = Object.entries({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
  }).filter(([, v]) => !v).map(([k]) => k);
  if (!faltam.length && !(await clienteServidor().rpc("instalado")).error) redirect("/entrar");
  return (
    <Capa titulo="Configuração pendente">
      {faltam.length ? (
        <Aviso tom="aviso">O aplicativo ainda não está ligado ao banco de dados. Falta preencher na hospedagem: <ul className="mt-2 list-disc pl-5 font-mono text-xs break-all">{faltam.map((f) => <li key={f}>{f}</li>)}</ul></Aviso>
      ) : (
        <Aviso tom="aviso">As chaves foram informadas, mas o banco não respondeu como esperado. Confira se as migrações foram aplicadas, se as chaves estão corretas e se o projeto do Supabase não está pausado.</Aviso>
      )}
      <p className="mt-4 text-sm text-slate-600">O passo a passo está no arquivo docs/PUBLICACAO.md do projeto.</p>
    </Capa>
  );
}
