import Link from "next/link";
import { ChevronRight, ShieldAlert, ThumbsUp } from "lucide-react";
import { hojeISO } from "@/lib/datas";
import { exigirUsuario } from "@/lib/sessao";
import { clienteUsuario } from "@/lib/supabase/servidor";

export default async function Inicio() {
  const u = await exigirUsuario();
  const db = await clienteUsuario();
  const conta = { count: "exact", head: true } as const;
  const gestao = u.perfil !== "colaborador";
  const [minhas, analise, validar, atrasadas] = await Promise.all([
    db.from("atos_inseguros").select("id", conta).throwOnError().eq("responsavel_id", u.id).in("status", ["acao_definida", "em_andamento"]),
    gestao ? db.from("atos_inseguros").select("id", conta).throwOnError().in("status", ["novo", "em_analise"]) : null,
    gestao ? db.from("reconhecimentos").select("id", conta).throwOnError().eq("status", "aguardando") : null,
    gestao ? db.from("atos_inseguros").select("id", conta).throwOnError().in("status", ["acao_definida", "em_andamento"]).lt("prazo", hojeISO()) : null,
  ]);
  const pendencias = [
    { n: minhas.count, texto: "Ações sob sua responsabilidade", href: "/atos?meus=1" },
    { n: atrasadas?.count, texto: "Ações corretivas atrasadas", href: "/atos?atrasados=1", alerta: true },
    { n: analise?.count, texto: "Atos inseguros para analisar", href: "/atos?status=pendentes" },
    { n: validar?.count, texto: "Reconhecimentos para validar", href: "/reconhecimentos?status=aguardando" },
  ].filter((p) => p.n);

  return (
    <>
      <h1 className="text-3xl font-bold">Olá, {u.nome.split(" ")[0]}</h1>
      <p className="mb-5 text-slate-600">{u.obras?.nome ?? u.empresas?.nome ?? "O que você viu hoje?"}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Link href="/registrar/ato" className="flex min-h-40 flex-col justify-between rounded-2xl bg-laranja-700 p-5 text-white hover:bg-laranja-800 active:bg-laranja-800">
          <ShieldAlert size={42} strokeWidth={1.75} aria-hidden />
          <span><span className="block font-titulo text-3xl leading-tight font-bold">Registrar ato inseguro</span><span className="text-white/95">Vi algo que pode causar acidente</span></span>
        </Link>
        <Link href="/registrar/atitude" className="flex min-h-40 flex-col justify-between rounded-2xl bg-verde-700 p-5 text-white hover:bg-verde-800 active:bg-verde-800">
          <ThumbsUp size={42} strokeWidth={1.75} aria-hidden />
          <span><span className="block font-titulo text-3xl leading-tight font-bold">Registrar atitude segura</span><span className="text-white/95">Quero elogiar quem fez o certo</span></span>
        </Link>
      </div>
      {pendencias.length > 0 && (
        <section className="mt-7">
          <h2 className="mb-2 text-xl font-bold">Esperando por você</h2>
          <ul className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            {pendencias.map((p) => (
              <li key={p.href} className="border-b border-slate-200 last:border-0">
                <Link href={p.href} className="flex min-h-14 items-center gap-3 px-4">
                  <span className={`min-w-8 font-titulo text-2xl font-bold ${p.alerta ? "text-vermelho-700" : "text-marinho-900"}`}>{p.n}</span>
                  <span className="flex-1 font-medium">{p.texto}</span><ChevronRight size={20} className="text-slate-500" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
