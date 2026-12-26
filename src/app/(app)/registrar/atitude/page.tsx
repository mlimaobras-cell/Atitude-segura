import type { Metadata } from "next";
import { Titulo, Vazio } from "@/components/ui";
import { exigirUsuario } from "@/lib/sessao";
import { clienteUsuario } from "@/lib/supabase/servidor";
import { FormularioRegistro } from "../formulario";

export const metadata: Metadata = { title: "Registrar atitude segura" };

export default async function Pagina() {
  const u = await exigirUsuario();
  const db = await clienteUsuario();
  const [{ data }, { data: outras }] = await Promise.all([db.rpc("obras_para_registro").throwOnError(), db.rpc("outras_empresas").throwOnError()]);
  // A obra do próprio colaborador vem primeiro.
  const obras = (data ?? []).sort((a, b) => Number(b.id === u.obra_id) - Number(a.id === u.obra_id));
  return (
    <div className="mx-auto max-w-2xl">
      <Titulo voltar="/">Registrar atitude segura</Titulo>
      {obras.length ? <FormularioRegistro tipo="atitude" obras={obras} nome={u.nome} outrasEmpresas={outras ?? []} /> : <Vazio titulo="Nenhuma obra ativa">Peça à Segurança do Trabalho para vincular você a uma obra.</Vazio>}
    </div>
  );
}
