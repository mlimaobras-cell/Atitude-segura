"use client";
import Link from "next/link";
import { useState } from "react";
import { Check, Copy, LoaderCircle } from "lucide-react";
import { Aviso } from "@/components/ui";
import { PERFIS, type Perfil } from "@/lib/dominio";
import { criarUsuario, editarUsuario, redefinirSenha, type ResultadoUsuario } from "../acoes";

type Obra = { id: string; nome: string; empresa_id: string; ativo: boolean };
export type UsuarioEditavel = { id: string; usuario: string; nome: string; matricula: string | null; funcao: string | null; perfil: string; admin_geral: boolean; empresa_id: string | null; obra_id: string | null; ativo: boolean; obras_geridas: string[] };

function SenhaGerada({ usuario, senha }: { usuario: string; senha: string }) {
  const [copiado, setCopiado] = useState(false);
  const texto = `Atitude Segura\nUsuário: ${usuario}\nSenha provisória: ${senha}`;
  return (
    <div className="space-y-3 rounded-xl border-2 border-verde-700 bg-verde-50 p-4">
      <p className="font-semibold text-verde-800">Anote agora: esta senha não será mostrada de novo.</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1"><dt>Usuário</dt><dd className="font-bold wrap-anywhere">{usuario}</dd><dt>Senha</dt><dd className="font-mono text-xl font-bold tracking-wider">{senha}</dd></dl>
      <p className="text-sm">Entregue em particular. A pessoa cria a própria senha no primeiro acesso.</p>
      <button type="button" className="botao-claro w-full" onClick={() => navigator.clipboard.writeText(texto).then(() => setCopiado(true), () => {})}>{copiado ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />} {copiado ? "Copiado" : "Copiar"}</button>
    </div>
  );
}

export function FormUsuario({ alvo, empresas, obras, geral, proprio }: { alvo?: UsuarioEditavel; empresas: { id: string; nome: string }[]; obras: Obra[]; geral: boolean; proprio?: boolean }) {
  const [perfil, setPerfil] = useState<Perfil>((alvo?.perfil as Perfil) ?? "colaborador");
  const [empresa, setEmpresa] = useState(alvo?.empresa_id ?? (empresas.length === 1 ? empresas[0].id : ""));
  const [r, setR] = useState<ResultadoUsuario>({});
  const [ocupado, setOcupado] = useState(false);
  const daEmpresa = obras.filter((o) => o.empresa_id === empresa && (o.ativo || o.id === alvo?.obra_id || alvo?.obras_geridas.includes(o.id)));

  async function rodar(acao: () => Promise<ResultadoUsuario>) {
    setOcupado(true);
    setR({});
    try { setR(await acao()); } catch { setR({ erro: "Sem conexão. Tente novamente." }); }
    setOcupado(false);
  }

  if (!alvo && r.senha) {
    return <div className="space-y-4"><SenhaGerada usuario={r.usuario!} senha={r.senha} /><button className="botao-primario w-full" onClick={() => window.location.reload()}>Cadastrar outra pessoa</button><Link href="/admin/usuarios" className="botao-claro w-full">Ver usuários</Link></div>;
  }
  return (
    <div className="space-y-6">
      <form className="cartao space-y-4" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); rodar(() => (alvo ? editarUsuario(alvo.id, f) : criarUsuario(f))); }}>
        <div><label className="rotulo" htmlFor="nome">Nome completo</label><input id="nome" name="nome" className="campo" required minLength={3} maxLength={120} defaultValue={alvo?.nome} autoComplete="off" /></div>
        <div><label className="rotulo" htmlFor="usuario">Usuário para entrar</label><input id="usuario" name="usuario" className="campo" required disabled={!!alvo} defaultValue={alvo?.usuario} autoCapitalize="none" autoComplete="off" placeholder="ex.: joao.souza" />{alvo && <p className="mt-1 text-sm text-slate-600">O nome de usuário não pode ser alterado.</p>}</div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="rotulo" htmlFor="matricula">Matrícula</label><input id="matricula" name="matricula" className="campo" maxLength={40} defaultValue={alvo?.matricula ?? ""} /></div>
          <div><label className="rotulo" htmlFor="funcao">Função</label><input id="funcao" name="funcao" className="campo" maxLength={80} defaultValue={alvo?.funcao ?? ""} placeholder="ex.: Montador" /></div>
        </div>
        {proprio && <Aviso>Este é o seu usuário. Nível de acesso, empresa e situação só podem ser mudados por outro administrador.</Aviso>}
        <div className={proprio ? "hidden" : "space-y-4"}>
          <div><label className="rotulo" htmlFor="empresa">Empresa</label><select id="empresa" name="empresa" className="campo" value={empresa} onChange={(e) => setEmpresa(e.target.value)} required={!proprio}><option value="">Escolha</option>{empresas.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</select></div>
          <div><label className="rotulo" htmlFor="perfil">Nível de acesso</label><select id="perfil" name="perfil" className="campo" value={perfil} onChange={(e) => setPerfil(e.target.value as Perfil)}>{Object.entries(PERFIS).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></div>
          {perfil === "admin" && geral && <label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="admin_geral" value="sim" defaultChecked={alvo?.admin_geral} className="size-5 shrink-0 accent-marinho-900" /><span><b>Administrador geral</b>: vê e administra todas as empresas</span></label>}
          {perfil === "gestor" && (
            <fieldset><legend className="rotulo">Obras sob responsabilidade</legend>
              {daEmpresa.length ? daEmpresa.map((o) => <label key={o.id} className="flex min-h-11 items-center gap-3"><input type="checkbox" name="obras_geridas" value={o.id} defaultChecked={alvo?.obras_geridas.includes(o.id)} className="size-5 accent-marinho-900" /> {o.nome}</label>) : <p className="text-slate-600">Escolha uma empresa com obras cadastradas.</p>}
            </fieldset>
          )}
        </div>
        <div><label className="rotulo" htmlFor="obra">Obra em que trabalha {perfil !== "colaborador" && <span className="font-normal text-slate-600">(opcional)</span>}</label><select key={empresa} id="obra" name="obra" className="campo" defaultValue={alvo?.obra_id ?? (daEmpresa.length === 1 && !alvo ? daEmpresa[0].id : "")} required={perfil === "colaborador"}><option value="">Escolha</option>{daEmpresa.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}</select></div>
        {alvo && !proprio && <div><label className="rotulo" htmlFor="ativo">Situação</label><select id="ativo" name="ativo" className="campo" defaultValue={alvo.ativo ? "sim" : "nao"}><option value="sim">Ativo</option><option value="nao">Desativado (não entra mais no aplicativo)</option></select></div>}
        {r.erro && <Aviso tom="erro">{r.erro}</Aviso>}
        {r.ok && !r.senha && <Aviso tom="ok">Alterações salvas.</Aviso>}
        <button className="botao-primario w-full" disabled={ocupado}>{ocupado && <LoaderCircle size={18} className="animate-spin" aria-hidden />} {alvo ? "Salvar" : "Cadastrar"}</button>
      </form>
      {alvo && !proprio && (
        <section className="cartao space-y-3"><h2 className="text-xl font-bold">Esqueceu a senha?</h2>
          {r.senha ? <SenhaGerada usuario={alvo.usuario} senha={r.senha} /> : <><p className="text-slate-600">A senha atual deixa de funcionar e uma nova senha provisória é criada.</p><button className="botao-claro w-full" disabled={ocupado} onClick={() => rodar(() => redefinirSenha(alvo.id))}>Gerar senha provisória</button></>}
        </section>
      )}
    </div>
  );
}
