import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Titulo } from "@/components/ui";
import { ehId } from "@/lib/parametros";
import { exigirPerfil } from "@/lib/sessao";
import { clienteUsuario } from "@/lib/supabase/servidor";
import { FormUsuario } from "../formulario";

export const metadata: Metadata = { title: "Usuário" };

export default async function Pagina({ params }: PageProps<"/admin/usuarios/[id]">) {
  const eu = await exigirPerfil("admin");
  const { id } = await params;
  const novo = id === "novo";
  if (!novo && !ehId(id)) notFound();
  const db = await clienteUsuario();
  const [{ data: empresas }, { data: obras }, { data: alvo }, { data: geridas }] = await Promise.all([
    db.from("empresas").select("id, nome").throwOnError().order("nome"),
    db.from("obras").select("id, nome, empresa_id, ativo").throwOnError().order("nome"),
    novo ? { data: null } : db.from("usuarios").select("id, usuario, nome, matricula, funcao, perfil, admin_geral, empresa_id, obra_id, ativo").throwOnError().eq("id", id).maybeSingle(),
    novo ? { data: null } : db.from("gestor_obras").select("obra_id").throwOnError().eq("usuario_id", id),
  ]);
  if (!novo && !alvo) notFound();
  return (
    <div className="mx-auto max-w-2xl">
      <Titulo voltar="/admin/usuarios">{alvo?.nome ?? "Novo usuário"}</Titulo>
      <FormUsuario alvo={alvo ? { ...alvo, obras_geridas: (geridas ?? []).map((g) => g.obra_id) } : undefined} empresas={empresas ?? []} obras={obras ?? []} geral={eu.admin_geral} proprio={alvo?.id === eu.id} />
    </div>
  );
}
