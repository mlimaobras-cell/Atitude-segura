import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { Paginacao, Titulo, Vazio } from "@/components/ui";
import { PERFIS, rotulo } from "@/lib/dominio";
import { lerParametros } from "@/lib/parametros";
import { exigirPerfil } from "@/lib/sessao";
import { clienteUsuario } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Usuários" };
const POR_PAGINA = 30;

export default async function Pagina({ searchParams }: PageProps<"/admin/usuarios">) {
  await exigirPerfil("admin");
  const p = lerParametros(await searchParams);
  // Só letras, números, espaço, ponto e traço: os demais têm significado na sintaxe do filtro.
  const busca = p.txt("busca")?.replace(/[^\p{L}\p{N} .-]/gu, "").trim().slice(0, 60);
  const db = await clienteUsuario();
  let q = db.from("usuarios").select("id, usuario, nome, matricula, funcao, perfil, admin_geral, ativo, empresas(nome), obras!usuarios_obra_id_empresa_id_fkey(nome)", { count: "exact" }).throwOnError();
  if (busca) q = q.or(`nome.ilike."%${busca}%",usuario.ilike."%${busca}%",matricula.ilike."%${busca}%"`);
  const { data, count } = await q.order("ativo", { ascending: false }).order("nome").range((p.pagina - 1) * POR_PAGINA, p.pagina * POR_PAGINA - 1);
  return (
    <>
      <Titulo acao={<Link href="/admin/usuarios/novo" className="botao-primario"><Plus size={19} aria-hidden /> Novo usuário</Link>}>Usuários</Titulo>
      <form className="mb-4 flex gap-2"><label className="sr-only" htmlFor="busca">Buscar</label><input id="busca" name="busca" type="search" className="campo" placeholder="Nome, usuário ou matrícula" defaultValue={busca} /><button className="botao-claro" aria-label="Buscar"><Search size={20} /></button></form>
      {!data?.length ? <Vazio titulo="Ninguém encontrado" /> : (
        <ul className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          {data.map((u) => (
            <li key={u.id} className="border-b border-slate-200 last:border-0"><Link href={`/admin/usuarios/${u.id}`} className={`block p-4 hover:bg-slate-50 ${u.ativo ? "" : "text-slate-600"}`}>
              <span className="flex flex-wrap items-center justify-between gap-2"><b className="text-marinho-900">{u.nome}</b><span className={`selo ${u.ativo ? "bg-marinho-50 text-marinho-800" : "bg-slate-200 text-slate-700"}`}>{u.ativo ? (u.admin_geral ? "Administrador geral" : u.perfil === "admin" ? "Administrador" : rotulo(PERFIS, u.perfil)) : "Desativado"}</span></span>
              <span className="mt-0.5 block text-sm text-slate-600">{[u.usuario, u.matricula && `matrícula ${u.matricula}`, u.funcao, u.obras?.nome ?? u.empresas?.nome].filter(Boolean).join(" · ")}</span>
            </Link></li>
          ))}
        </ul>
      )}
      <Paginacao pagina={p.pagina} total={count ?? 0} porPagina={POR_PAGINA} parametros={{ busca }} />
    </>
  );
}
