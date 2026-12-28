import type { Metadata } from "next";
import { Paginacao, Titulo, Vazio } from "@/components/ui";
import { dataHora } from "@/lib/datas";
import { lerParametros } from "@/lib/parametros";
import { exigirPerfil } from "@/lib/sessao";
import { clienteUsuario } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Auditoria" };
const POR_PAGINA = 40;
const TABELAS: Record<string, string> = { empresas: "Empresa", obras: "Obra", usuarios: "Usuário", gestor_obras: "Obra do gestor" };
const OPERACOES: Record<string, string> = { INSERT: "criado", UPDATE: "alterado", DELETE: "removido" };
const CAMPOS: Record<string, string> = {
  nome: "nome", cnpj: "CNPJ", permite_anonimo: "registro anônimo", dias_alerta_prazo: "antecedência do aviso", contato_privacidade: "contato LGPD", ativo: "ativo", cidade: "cidade",
  contato_seguranca_nome: "contato da Segurança", contato_seguranca_telefone: "telefone de emergência", matricula: "matrícula", funcao: "função", perfil: "nível de acesso", admin_geral: "administrador geral",
  empresa_id: "empresa", obra_id: "obra", deve_trocar_senha: "senha provisória", termo_versao: "aviso de privacidade", termo_aceito_em: "data de ciência",
};
type Linha = Record<string, unknown> | null;
const valor = (v: unknown) => (v === true ? "sim" : v === false ? "não" : v === null || v === undefined || v === "" ? "vazio" : String(v));

export default async function Pagina({ searchParams }: PageProps<"/admin/auditoria">) {
  await exigirPerfil("admin");
  const { pagina } = lerParametros(await searchParams);
  const db = await clienteUsuario();
  const { data, count } = await db.from("auditoria").select("*", { count: "exact" }).throwOnError().order("id", { ascending: false }).range((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA - 1);
  return (
    <>
      <Titulo apoio="Alterações em cadastros e permissões. Ninguém consegue apagar ou editar este histórico pelo aplicativo.">Auditoria</Titulo>
      {!data?.length ? <Vazio titulo="Nenhuma alteração registrada" /> : (
        <ul className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          {data.map((a) => {
            const antes = a.antes as Linha, depois = a.depois as Linha;
            const mudou = a.operacao === "UPDATE" ? Object.keys(CAMPOS).filter((k) => valor(antes?.[k]) !== valor(depois?.[k])) : [];
            return (
              <li key={a.id} className="border-b border-slate-200 p-4 last:border-0">
                <p><b className="text-marinho-900">{TABELAS[a.tabela] ?? a.tabela} {OPERACOES[a.operacao]}</b>{(depois ?? antes)?.nome ? `: ${(depois ?? antes)!.nome}` : ""}</p>
                {mudou.map((k) => <p key={k} className="text-sm wrap-anywhere">{CAMPOS[k]}{k.endsWith("_id") ? " alterada" : `: ${valor(antes?.[k])} → ${valor(depois?.[k])}`}</p>)}
                <p className="text-sm text-slate-600">{dataHora(a.criado_em)} · {a.ator_nome ?? "Sistema"}</p>
              </li>
            );
          })}
        </ul>
      )}
      <Paginacao pagina={pagina} total={count ?? 0} porPagina={POR_PAGINA} parametros={{}} />
    </>
  );
}
