import type { Metadata } from "next";
import { Aviso, Titulo } from "@/components/ui";
import { hojeISO } from "@/lib/datas";
import { exigirPerfil } from "@/lib/sessao";
import { clienteUsuario } from "@/lib/supabase/servidor";
import { FormRelatorio } from "./form";

export const metadata: Metadata = { title: "Relatórios" };

export default async function Pagina() {
  await exigirPerfil("gestor", "admin");
  const db = await clienteUsuario();
  const [{ data: obras }, { data: empresas }, { data: outras }] = await Promise.all([db.from("obras").select("id, nome, empresa_id").throwOnError().order("nome"), db.from("empresas").select("id, nome").throwOnError().order("nome"), db.rpc("outras_empresas").throwOnError()]);
  const hoje = hojeISO();
  return (
    <>
      <Titulo>Relatórios</Titulo>
      <div className="mb-4"><Aviso>Os relatórios trazem fotos e descrições, mas não trazem quem registrou nem quem estava envolvido. Para entregar a alguém de fora, use o relatório para auditoria.</Aviso></div>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <section className="cartao"><h2 className="mb-1 text-xl font-bold">Desempenho mensal por obra</h2><p className="mb-4 text-slate-600">Resumo do mês, comparação com o mês anterior e ocorrências.</p><FormRelatorio tipo="mensal" obras={obras ?? []} empresas={empresas ?? []} hoje={hoje} /></section>
        <section className="cartao"><h2 className="mb-1 text-xl font-bold">Relatório por período</h2><p className="mb-4 text-slate-600">Ocorrências, ações corretivas, reconhecimentos e indicadores.</p><FormRelatorio tipo="periodo" outras={outras ?? []} obras={obras ?? []} empresas={empresas ?? []} hoje={hoje} /></section>
        <section className="cartao lg:col-span-2"><h2 className="mb-1 text-xl font-bold">Relatório para auditoria</h2><p className="mb-4 text-slate-600">Para público externo. Você escolhe o alcance e o que ocultar. A primeira página informa os filtros usados e o que foi omitido; os registros no aplicativo não mudam.</p><FormRelatorio tipo="externo" obras={obras ?? []} empresas={empresas ?? []} hoje={hoje} /></section>
      </div>
    </>
  );
}
