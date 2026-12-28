"use client";
import { useState } from "react";
import { FileSpreadsheet, FileText, LoaderCircle } from "lucide-react";
import { Aviso } from "@/components/ui";
import { FILTRO_CATEGORIA_ATITUDE, FILTRO_CATEGORIA_ATO } from "@/lib/dominio";
import { OCULTAVEIS } from "@/lib/relatorios/ocultar";

type Obra = { id: string; nome: string; empresa_id: string };

export function FormRelatorio({ tipo, obras, empresas, outras = [], hoje }: { tipo: "mensal" | "periodo" | "externo"; outras?: string[]; obras: Obra[]; empresas: { id: string; nome: string }[]; hoje: string }) {
  const [empresa, setEmpresa] = useState(empresas.length === 1 ? empresas[0].id : "");
  const [gerando, setGerando] = useState("");
  const [erro, setErro] = useState("");
  const lista = obras.filter((o) => !empresa || o.empresa_id === empresa);

  async function gerar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formato = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement).value;
    const q = new URLSearchParams([...new FormData(e.currentTarget).entries()].filter(([, v]) => v) as [string, string][]);
    q.set("tipo", tipo);
    q.set("formato", formato);
    setErro("");
    setGerando(formato);
    try {
      const r = await fetch(`/api/relatorios?${q}`);
      if (!r.ok) throw new Error(r.status < 500 ? await r.text() : "");
      const link = document.createElement("a");
      link.href = URL.createObjectURL(await r.blob());
      link.download = r.headers.get("x-nome-arquivo") ?? `relatorio.${formato}`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    } catch (x) {
      setErro((x as Error).message.length > 3 && !(x instanceof TypeError) ? (x as Error).message : "Não foi possível gerar o relatório. Tente novamente.");
    }
    setGerando("");
  }

  const Botao = ({ formato }: { formato: "pdf" | "xlsx" }) => (
    <button name="formato" value={formato} disabled={!!gerando} className={`${formato === "pdf" ? "botao-primario" : "botao-claro"} flex-1`}>
      {gerando === formato ? <LoaderCircle size={18} className="animate-spin" aria-hidden /> : formato === "pdf" ? <FileText size={18} aria-hidden /> : <FileSpreadsheet size={18} aria-hidden />} {formato === "pdf" ? "PDF" : "Excel"}
    </button>
  );
  return (
    <form onSubmit={gerar} className="space-y-4">
      {empresas.length > 1 && <div><label className="rotulo" htmlFor={`${tipo}-empresa`}>Empresa</label><select id={`${tipo}-empresa`} name="empresa" className="campo" value={empresa} onChange={(e) => setEmpresa(e.target.value)} required={tipo !== "mensal"}><option value="">Escolha</option>{empresas.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</select></div>}
      <div><label className="rotulo" htmlFor={`${tipo}-obra`}>Obra</label><select id={`${tipo}-obra`} name="obra" className="campo" required={tipo === "mensal"}><option value="">{tipo === "mensal" ? "Escolha" : "Todas as obras"}</option>{lista.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</select></div>
      {tipo === "mensal" ? <div><label className="rotulo" htmlFor="mes">Mês</label><input id="mes" name="mes" type="month" className="campo" defaultValue={hoje.slice(0, 7)} max={hoje.slice(0, 7)} required /></div> : (
        <div className="grid grid-cols-2 gap-3"><div><label className="rotulo" htmlFor={`${tipo}-inicio`}>De</label><input id={`${tipo}-inicio`} name="inicio" type="date" className="campo" defaultValue={`${hoje.slice(0, 7)}-01`} max={hoje} required /></div><div><label className="rotulo" htmlFor={`${tipo}-fim`}>Até</label><input id={`${tipo}-fim`} name="fim" type="date" className="campo" defaultValue={hoje} max={hoje} required /></div></div>
      )}
      {tipo === "periodo" && outras.length > 0 && <div><label className="rotulo" htmlFor="periodo-outra">Outra empresa envolvida</label><select id="periodo-outra" name="outra" className="campo"><option value="">Todos os registros</option>{outras.map((n) => <option key={n}>{n}</option>)}</select></div>}
      {tipo === "externo" && (
        <>
          <div><label className="rotulo" htmlFor="externo-categoria">Categoria</label><select id="externo-categoria" name="categoria" className="campo"><option value="">Todas as categorias</option>
            {[["Atos inseguros", FILTRO_CATEGORIA_ATO] as const, ["Atitudes seguras", FILTRO_CATEGORIA_ATITUDE] as const].map(([g, m]) => <optgroup key={g} label={g}>{Object.entries(m).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</optgroup>)}
          </select></div>
          <fieldset><legend className="rotulo">O que ocultar</legend>
            {Object.entries(OCULTAVEIS).map(([v, n]) => <label key={v} className="flex min-h-11 items-center gap-3 font-medium"><input type="checkbox" name="ocultar" value={v} defaultChecked={v !== "textos"} className="size-5 shrink-0 accent-marinho-900" /> {n}</label>)}
          </fieldset>
          <p className="text-sm text-slate-600">Os nomes cadastrados também são trocados dentro das descrições, mas apelidos e nomes incompletos podem escapar. Leia o arquivo antes de entregar.</p>
        </>
      )}
      {erro && <Aviso tom="erro">{erro}</Aviso>}
      <div className="flex gap-3">{Botao({ formato: "pdf" })}{Botao({ formato: "xlsx" })}</div>
    </form>
  );
}
