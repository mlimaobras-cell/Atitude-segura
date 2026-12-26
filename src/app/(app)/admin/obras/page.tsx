import type { Metadata } from "next";
import { BotaoEnviar, Formulario } from "@/components/formulario";
import { Titulo, Vazio } from "@/components/ui";
import { exigirPerfil } from "@/lib/sessao";
import { clienteUsuario } from "@/lib/supabase/servidor";
import { salvarObra } from "../acoes";

export const metadata: Metadata = { title: "Obras" };
type Obra = { id: string; empresa_id: string; nome: string; cidade: string | null; contato_seguranca_nome: string | null; contato_seguranca_telefone: string | null; ativo: boolean };

function Campos({ o, empresas }: { o?: Obra; empresas: { id: string; nome: string }[] }) {
  const k = o?.id ?? "nova";
  return (
    <Formulario acao={salvarObra.bind(null, o?.id ?? null)}>
      {o ? <input type="hidden" name="empresa" value={o.empresa_id} /> : <div><label className="rotulo" htmlFor="empresa">Empresa</label><select id="empresa" name="empresa" className="campo" required defaultValue={empresas.length === 1 ? empresas[0].id : ""}><option value="">Escolha</option>{empresas.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}</select></div>}
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="rotulo" htmlFor={`nome-${k}`}>Nome da obra</label><input id={`nome-${k}`} name="nome" className="campo" required minLength={2} maxLength={120} defaultValue={o?.nome} /></div>
        <div><label className="rotulo" htmlFor={`cidade-${k}`}>Cidade</label><input id={`cidade-${k}`} name="cidade" className="campo" maxLength={120} defaultValue={o?.cidade ?? ""} /></div>
        <div><label className="rotulo" htmlFor={`cn-${k}`}>Contato da Segurança</label><input id={`cn-${k}`} name="contato_nome" className="campo" maxLength={120} defaultValue={o?.contato_seguranca_nome ?? ""} /></div>
        <div><label className="rotulo" htmlFor={`ct-${k}`}>Telefone de emergência</label><input id={`ct-${k}`} name="contato_telefone" type="tel" className="campo" maxLength={30} defaultValue={o?.contato_seguranca_telefone ?? ""} /></div>
      </div>
      <p className="text-sm text-slate-600">O telefone aparece como botão de ligação quando alguém relata perigo grave e iminente.</p>
      {o && <div><label className="rotulo" htmlFor={`ativo-${k}`}>Situação</label><select id={`ativo-${k}`} name="ativo" className="campo" defaultValue={o.ativo ? "sim" : "nao"}><option value="sim">Ativa</option><option value="nao">Encerrada (não recebe registros)</option></select></div>}
      <BotaoEnviar>{o ? "Salvar" : "Cadastrar obra"}</BotaoEnviar>
    </Formulario>
  );
}

export default async function Pagina() {
  await exigirPerfil("admin");
  const db = await clienteUsuario();
  const [{ data: empresas }, { data: obras }] = await Promise.all([db.from("empresas").select("id, nome").throwOnError().order("nome"), db.from("obras").select("*").throwOnError().order("ativo", { ascending: false }).order("nome")]);
  const nomes = Object.fromEntries((empresas ?? []).map((e) => [e.id, e.nome]));
  return (
    <div className="mx-auto max-w-3xl">
      <Titulo>Obras</Titulo>
      <div className="space-y-3">
        {!obras?.length && <Vazio titulo="Nenhuma obra cadastrada" />}
        {(obras ?? []).map((o) => (
          <details key={`${o.id}-${JSON.stringify(o)}`} className="cartao">
            <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3"><span><b className="text-marinho-900">{o.nome}</b><span className="block text-sm text-slate-600">{[nomes[o.empresa_id], o.cidade].filter(Boolean).join(" · ")}</span></span>{!o.ativo ? <span className="selo bg-slate-200 text-slate-700">Encerrada</span> : !o.contato_seguranca_telefone && <span className="selo bg-laranja-50 text-laranja-800">Sem telefone de emergência</span>}</summary>
            <div className="mt-4"><Campos o={o} empresas={empresas ?? []} /></div>
          </details>
        ))}
        <details className="cartao border-dashed border-slate-400"><summary className="flex min-h-11 cursor-pointer items-center font-semibold text-marinho-600">Cadastrar nova obra</summary><div className="mt-4"><Campos empresas={empresas ?? []} /></div></details>
      </div>
    </div>
  );
}
