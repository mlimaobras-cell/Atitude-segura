import type { Metadata } from "next";
import Link from "next/link";
import { Filtros } from "@/components/filtros";
import { Paginacao, SeloStatus, Titulo, Vazio } from "@/components/ui";
import { data } from "@/lib/datas";
import { CATEGORIAS_ATITUDE, STATUS_RECONHECIMENTO, rotulo } from "@/lib/dominio";
import { filtroOutraEmpresa, lerParametros } from "@/lib/parametros";
import { exigirPerfil } from "@/lib/sessao";
import { clienteUsuario } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Reconhecimentos" };
const POR_PAGINA = 25;
const lista = (m: Record<string, string>) => Object.entries(m).map(([valor, texto]) => ({ valor, texto }));

export default async function Pagina({ searchParams }: PageProps<"/reconhecimentos">) {
  await exigirPerfil("gestor", "admin");
  const p = lerParametros(await searchParams);
  const f = { obra: p.id("obra"), status: p.de("status", STATUS_RECONHECIMENTO), categoria: p.de("categoria", CATEGORIAS_ATITUDE), outra: p.txt("outra") };
  const db = await clienteUsuario();
  let q = db.from("reconhecimentos").select("id, numero, criado_em, local, categoria, descricao, status, reconhecido_nome, reconhecido_funcao, outra_empresa, obras(nome)", { count: "exact" }).throwOnError();
  if (f.obra) q = q.eq("obra_id", f.obra);
  if (f.status) q = q.eq("status", f.status);
  if (f.categoria) q = q.eq("categoria", f.categoria);
  if (f.outra) q = q.eq("outra_empresa", f.outra);
  const inicio = (p.pagina - 1) * POR_PAGINA;
  const [{ data: itens, count }, { data: obras }, { data: outras }] = await Promise.all([
    q.order("criado_em", { ascending: false }).range(inicio, inicio + POR_PAGINA - 1),
    db.from("obras").select("id, nome").throwOnError().order("nome"),
    db.rpc("outras_empresas").throwOnError(),
  ]);
  return (
    <>
      <Titulo>Reconhecimentos</Titulo>
      <Filtros base="/reconhecimentos" valores={f} filtros={[
        ...((obras?.length ?? 0) > 1 ? [{ nome: "obra", rotulo: "Obra", opcoes: obras!.map((o) => ({ valor: o.id, texto: o.nome })) }] : []),
        { nome: "status", rotulo: "Status", opcoes: lista(STATUS_RECONHECIMENTO) },
        { nome: "categoria", rotulo: "Categoria", opcoes: lista(CATEGORIAS_ATITUDE) },
        ...filtroOutraEmpresa(outras),
      ]} />
      {!itens?.length ? <Vazio titulo="Nenhum reconhecimento aqui">Os elogios enviados pela equipe aparecem nesta tela para validação.</Vazio> : (
        <ul className="space-y-3">
          {itens.map((r) => (
            <li key={r.id}><Link href={`/reconhecimentos/${r.id}`} className="cartao block hover:border-marinho-600">
              <SeloStatus status={r.status} />
              <p className="mt-2 font-semibold text-marinho-900">{r.reconhecido_nome}{r.reconhecido_funcao && <span className="font-normal text-slate-600"> · {r.reconhecido_funcao}</span>}</p>
              <p className="text-sm font-medium text-verde-800">{rotulo(CATEGORIAS_ATITUDE, r.categoria)}</p>
              <p className="mt-0.5 line-clamp-2 text-slate-700 wrap-anywhere">{r.descricao}</p>
              <p className="mt-2 flex flex-wrap gap-x-3 text-sm text-slate-600"><span className="tabular-nums">{r.numero}</span><span>{data(r.criado_em)}</span><span>{r.obras?.nome}</span>{r.outra_empresa && <span>Com {r.outra_empresa}</span>}</p>
            </Link></li>
          ))}
        </ul>
      )}
      <Paginacao pagina={p.pagina} total={count ?? 0} porPagina={POR_PAGINA} parametros={f} />
    </>
  );
}
