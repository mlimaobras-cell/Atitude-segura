import { dataHora, dataPura } from "@/lib/datas";
import { RISCOS, STATUS_ATO, rotulo } from "@/lib/dominio";

type Evento = { id: number; evento: string; ator_nome: string | null; detalhe: unknown; comentario: string | null; criado_em: string };

function descrever(e: Evento): string[] {
  const d = (e.detalhe ?? {}) as Record<string, string | boolean | null>;
  switch (e.evento) {
    case "criado": return ["Registro criado"];
    case "status": return [`Status: ${rotulo(STATUS_ATO, d.de as string)} para ${rotulo(STATUS_ATO, d.para as string)}`];
    case "comentario": return ["Comentário"];
    case "evidencia": return ["Foto da correção anexada"];
    case "validado": return ["Reconhecimento validado"];
    case "nao_validado": return ["Reconhecimento não validado"];
    case "tratativa": return [
      "classificacao" in d && `Risco classificado como ${rotulo(RISCOS, d.classificacao as string).toLowerCase()}`,
      "responsavel" in d && (d.responsavel ? `Responsável: ${d.responsavel}` : "Responsável removido"),
      "prazo" in d && (d.prazo ? `Prazo: ${dataPura(d.prazo as string)}` : "Prazo removido"),
      "acao" in d && (d.acao ? `Ação corretiva: ${d.acao}` : "Ação corretiva removida"),
      "outra_empresa" in d && (d.outra_empresa ? `Outra empresa envolvida: ${d.outra_empresa}` : "Outra empresa envolvida removida"),
      "exige_evidencia" in d && (d.exige_evidencia ? "Foto da correção passou a ser exigida" : "Foto da correção deixou de ser exigida"),
    ].filter((x): x is string => !!x);
    default: return [e.evento];
  }
}

export function LinhaDoTempo({ eventos }: { eventos: Evento[] }) {
  return (
    <ol className="space-y-4 border-l-2 border-slate-300 pl-4">
      {eventos.map((e) => (
        <li key={e.id} className="relative before:absolute before:top-1.5 before:-left-[1.4rem] before:size-2.5 before:rounded-full before:bg-marinho-600">
          {descrever(e).map((t) => <p key={t} className="font-medium wrap-anywhere">{t}</p>)}
          {e.comentario && <p className="mt-1 rounded-lg bg-slate-100 p-2.5 text-sm whitespace-pre-line wrap-anywhere">{e.comentario}</p>}
          <p className="mt-0.5 text-sm text-slate-600">{dataHora(e.criado_em)}{e.ator_nome && ` · ${e.ator_nome}`}</p>
        </li>
      ))}
    </ol>
  );
}
