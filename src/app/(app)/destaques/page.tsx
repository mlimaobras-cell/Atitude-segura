import type { Metadata } from "next";
import { Award } from "lucide-react";
import { GaleriaFotos } from "@/components/fotos-ver";
import { Titulo, Vazio } from "@/components/ui";
import { data } from "@/lib/datas";
import { CATEGORIAS_ATITUDE, rotulo } from "@/lib/dominio";
import { exigirUsuario } from "@/lib/sessao";
import { clienteUsuario } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Destaques da Segurança" };
type Destaques = {
  pessoas: { nome: string; funcao: string | null; obra: string; n: number; categorias: string[] }[];
  por_obra: { obra: string; n: number; nomes: string[] }[];
};
const vezes = (n: number) => (n === 1 ? "1 reconhecimento" : `${n} reconhecimentos`);

type Reconhecimento = {
  id: string; reconhecido_nome: string; reconhecido_funcao: string | null; categoria: string; descricao: string;
  validado_em: string | null; autor_nome: string; foto_publica: boolean; obras: { nome: string } | null; fotos: { caminho: string }[];
};
function Cartao({ r }: { r: Reconhecimento }) {
  return (
    <li className="cartao space-y-2">
      <p className="text-sm font-semibold text-verde-800">{rotulo(CATEGORIAS_ATITUDE, r.categoria)}</p>
      <p className="font-titulo text-2xl leading-tight font-bold text-marinho-900">{r.reconhecido_nome}</p>
      <p className="wrap-anywhere">{r.descricao}</p>
      {r.foto_publica && <GaleriaFotos caminhos={r.fotos.map((f) => f.caminho)} legenda="Foto" />}
      <p className="text-sm text-slate-600">{[r.reconhecido_funcao, r.obras?.nome, r.validado_em && data(r.validado_em)].filter(Boolean).join(" · ")}<br />Reconhecido por {r.autor_nome}</p>
    </li>
  );
}

export default async function Pagina() {
  const u = await exigirUsuario();
  const db = await clienteUsuario();
  const semana = new Date();
  semana.setDate(semana.getDate() - 7);
  const colunas = "id, reconhecido_nome, reconhecido_funcao, categoria, descricao, validado_em, autor_nome, foto_publica, obras(nome), fotos(caminho)";
  const [{ data: d }, { data: daSemana }, { data: recebidos }] = await Promise.all([
    db.rpc("destaques").throwOnError(),
    db.from("reconhecimentos").select(colunas).throwOnError().eq("status", "validado").gte("validado_em", semana.toISOString()).order("validado_em", { ascending: false }).limit(12),
    db.from("reconhecimentos").select(colunas).throwOnError().eq("status", "validado").eq("reconhecido_id", u.id).order("validado_em", { ascending: false }).limit(20),
  ]);
  const { pessoas, por_obra } = (d ?? { pessoas: [], por_obra: [] }) as Destaques;
  const nada = !pessoas.length && !recebidos?.length;
  return (
    <>
      <Titulo apoio="Quem faz o certo merece ser visto. Aqui só entram reconhecimentos validados.">Destaques da Segurança</Titulo>
      {nada ? <Vazio titulo="Os primeiros destaques aparecem em breve">Registre uma atitude segura de um colega. Depois de validada, ela aparece aqui.</Vazio> : (
        <div className="space-y-8">
          {!!recebidos?.length && <section><h2 className="mb-3 text-2xl font-bold">Reconhecimentos que você recebeu</h2><ul className="grid gap-3 md:grid-cols-2">{recebidos.map((r) => <Cartao key={r.id} r={r} />)}</ul></section>}
          <section><h2 className="mb-3 text-2xl font-bold">Atitudes da semana</h2>
            {daSemana?.length ? <ul className="grid gap-3 md:grid-cols-2">{daSemana.map((r) => <Cartao key={r.id} r={r} />)}</ul> : <p className="text-slate-600">Nenhum reconhecimento validado nos últimos 7 dias.</p>}</section>
          {!!pessoas.length && (
            <section><h2 className="text-2xl font-bold">Mais reconhecidos</h2><p className="mb-3 text-slate-600">Últimos 90 dias.</p>
              <ul className="grid gap-3 sm:grid-cols-2">{pessoas.map((p) => (
                <li key={p.nome + p.obra} className="cartao flex gap-3"><Award size={30} className="shrink-0 text-verde-700" aria-hidden />
                  <div><p className="font-semibold text-marinho-900">{p.nome}</p><p className="text-sm text-slate-600">{[p.funcao, p.obra].filter(Boolean).join(" · ")}</p>
                    <p className="mt-1 text-sm">{vezes(p.n)}: {p.categorias.map((c) => rotulo(CATEGORIAS_ATITUDE, c).toLowerCase()).join(", ")}</p></div></li>
              ))}</ul></section>
          )}
          {!!por_obra.length && (
            <section><h2 className="mb-3 text-2xl font-bold">Destaques de cada obra</h2>
              <ul className="overflow-hidden rounded-xl border border-slate-200 bg-white">{por_obra.map((o) => (
                <li key={o.obra} className="border-b border-slate-200 p-4 last:border-0"><p className="font-semibold text-marinho-900">{o.obra}</p><p className="text-sm text-slate-600">{vezes(o.n)}</p><p>{o.nomes.join(", ")}</p></li>
              ))}</ul></section>
          )}
        </div>
      )}
    </>
  );
}
