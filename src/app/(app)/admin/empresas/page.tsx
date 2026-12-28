import type { Metadata } from "next";
import { BotaoEnviar, Formulario } from "@/components/formulario";
import { Titulo } from "@/components/ui";
import { exigirPerfil } from "@/lib/sessao";
import { clienteUsuario } from "@/lib/supabase/servidor";
import { salvarEmpresa } from "../acoes";

export const metadata: Metadata = { title: "Empresas" };
type Empresa = { id: string; nome: string; cnpj: string | null; permite_anonimo: boolean; dias_alerta_prazo: number; contato_privacidade: string | null; ativo: boolean };

function Campos({ e, geral }: { e?: Empresa; geral: boolean }) {
  const k = e?.id ?? "nova";
  return (
    <Formulario acao={salvarEmpresa.bind(null, e?.id ?? null)}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="rotulo" htmlFor={`nome-${k}`}>Nome</label><input id={`nome-${k}`} name="nome" className="campo" required minLength={2} maxLength={120} defaultValue={e?.nome} /></div>
        <div><label className="rotulo" htmlFor={`cnpj-${k}`}>CNPJ (opcional)</label><input id={`cnpj-${k}`} name="cnpj" className="campo" maxLength={18} defaultValue={e?.cnpj ?? ""} /></div>
      </div>
      <label className="flex items-start gap-3 rounded-lg border border-slate-300 p-3"><input type="checkbox" name="permite_anonimo" value="sim" defaultChecked={e?.permite_anonimo} className="mt-0.5 size-5 shrink-0 accent-marinho-900" /><span><b>Permitir registro anônimo de atos inseguros</b><br /><span className="text-sm text-slate-600">A identidade não é gravada. Nem a administração consegue descobrir depois quem registrou.</span></span></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="rotulo" htmlFor={`dias-${k}`}>Avisar prazo com antecedência de (dias)</label><input id={`dias-${k}`} name="dias_alerta" type="number" inputMode="numeric" min={0} max={30} className="campo" defaultValue={e?.dias_alerta_prazo ?? 2} required /></div>
        <div><label className="rotulo" htmlFor={`dpo-${k}`}>Contato para dúvidas sobre dados (LGPD)</label><input id={`dpo-${k}`} name="contato_privacidade" className="campo" maxLength={200} defaultValue={e?.contato_privacidade ?? ""} placeholder="Nome, e-mail ou telefone" /></div>
      </div>
      {e && geral && <div><label className="rotulo" htmlFor={`ativo-${k}`}>Situação</label><select id={`ativo-${k}`} name="ativo" className="campo" defaultValue={e.ativo ? "sim" : "nao"}><option value="sim">Ativa</option><option value="nao">Desativada (não recebe registros)</option></select></div>}
      <BotaoEnviar>{e ? "Salvar" : "Cadastrar empresa"}</BotaoEnviar>
    </Formulario>
  );
}

export default async function Pagina() {
  const u = await exigirPerfil("admin");
  const db = await clienteUsuario();
  const { data } = await db.from("empresas").select("*").throwOnError().order("nome");
  return (
    <div className="mx-auto max-w-3xl">
      <Titulo>Empresas</Titulo>
      <div className="space-y-3">
        {(data ?? []).map((e) => (
          <details key={`${e.id}-${JSON.stringify(e)}`} className="cartao">
            <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 font-semibold text-marinho-900">{e.nome}<span className="selo bg-slate-200 text-slate-700">{!e.ativo ? "Desativada" : e.permite_anonimo ? "Aceita anônimo" : "Sem anônimo"}</span></summary>
            <div className="mt-4"><Campos e={e} geral={u.admin_geral} /></div>
          </details>
        ))}
        {u.admin_geral && <details className="cartao border-dashed border-slate-400"><summary className="flex min-h-11 cursor-pointer items-center font-semibold text-marinho-600">Cadastrar nova empresa</summary><div className="mt-4"><Campos geral /></div></details>}
      </div>
    </div>
  );
}
