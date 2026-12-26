import type { Metadata } from "next";
import Link from "next/link";
import { SeloStatus, Titulo, Vazio } from "@/components/ui";
import { data } from "@/lib/datas";
import { CATEGORIAS_ATITUDE, CATEGORIAS_ATO, rotulo } from "@/lib/dominio";
import { exigirUsuario } from "@/lib/sessao";
import { clienteUsuario } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Meus registros" };

export default async function Pagina() {
  const u = await exigirUsuario();
  const db = await clienteUsuario();
  const [{ data: atos }, { data: recs }] = await Promise.all([
    db.from("atos_inseguros").select("id, numero, criado_em, categoria, local, status, atos_identificacao!inner(autor_id)").throwOnError().eq("atos_identificacao.autor_id", u.id).order("criado_em", { ascending: false }).limit(50),
    db.from("reconhecimentos").select("id, numero, criado_em, categoria, reconhecido_nome, status").throwOnError().eq("autor_id", u.id).order("criado_em", { ascending: false }).limit(50),
  ]);
  const itens = [
    ...(atos ?? []).map((a) => ({ ...a, href: `/atos/${a.id}`, titulo: rotulo(CATEGORIAS_ATO, a.categoria), sub: a.local, ato: true })),
    ...(recs ?? []).map((r) => ({ ...r, href: `/reconhecimentos/${r.id}`, titulo: r.reconhecido_nome, sub: rotulo(CATEGORIAS_ATITUDE, r.categoria), ato: false })),
  ].sort((a, b) => b.criado_em.localeCompare(a.criado_em)).slice(0, 50);
  return (
    <>
      <Titulo apoio="Os 50 mais recentes. Registros anônimos não aparecem aqui, porque não guardamos quem os fez.">Meus registros</Titulo>
      {!itens.length ? <Vazio titulo="Você ainda não fez registros" acao={<Link href="/" className="botao-primario">Fazer o primeiro</Link>} /> : (
        <ul className="space-y-3">
          {itens.map((i) => (
            <li key={i.id}><Link href={i.href} className={`cartao block border-l-4 hover:border-marinho-600 ${i.ato ? "border-l-laranja-500" : "border-l-verde-700"}`}>
              <div className="flex flex-wrap items-start justify-between gap-2"><p className="font-semibold text-marinho-900">{i.titulo}</p><SeloStatus status={i.status} /></div>
              <p className="text-slate-700">{i.sub}</p>
              <p className="mt-1 text-sm text-slate-600"><span className="tabular-nums">{i.numero}</span> · {data(i.criado_em)}</p>
            </Link></li>
          ))}
        </ul>
      )}
    </>
  );
}
