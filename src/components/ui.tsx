import Link from "next/link";
import { AlertTriangle, ChevronLeft, ChevronRight, CircleAlert, CircleCheck, Info, OctagonAlert } from "lucide-react";
import { RISCOS, STATUS_ATO, STATUS_RECONHECIMENTO, rotulo } from "@/lib/dominio";

export function Marca({ tamanho = 36 }: { tamanho?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/marca.svg" alt="" width={tamanho} height={Math.round(tamanho * 1.22)} />;
}

export function Titulo({ children, voltar, acao, apoio }: { children: React.ReactNode; voltar?: string; acao?: React.ReactNode; apoio?: React.ReactNode }) {
  return (
    <header className="mb-5">
      {voltar && (
        <Link href={voltar} className="-ml-2 mb-1 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-marinho-600">
          <ChevronLeft size={18} aria-hidden /> Voltar
        </Link>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl leading-tight font-bold text-balance">{children}</h1>
        {acao}
      </div>
      {apoio && <p className="mt-1 max-w-prose text-slate-600">{apoio}</p>}
    </header>
  );
}

const TONS = {
  erro: ["border-vermelho-700/40 bg-vermelho-50 text-vermelho-800", CircleAlert],
  aviso: ["border-laranja-500/50 bg-laranja-50 text-laranja-800", AlertTriangle],
  info: ["border-marinho-600/30 bg-marinho-50 text-marinho-900", Info],
  ok: ["border-verde-700/30 bg-verde-50 text-verde-800", CircleCheck],
} as const;
export function Aviso({ tom = "info", children }: { tom?: keyof typeof TONS; children: React.ReactNode }) {
  const [classe, Icone] = TONS[tom];
  return (
    <div role={tom === "erro" ? "alert" : undefined} className={`flex gap-2.5 rounded-lg border p-3 text-sm ${classe}`}>
      <Icone size={19} className="mt-px shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function Vazio({ titulo, children, acao }: { titulo: string; children?: React.ReactNode; acao?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-400 bg-white px-5 py-9 text-center">
      <p className="font-titulo text-xl font-bold text-marinho-900">{titulo}</p>
      {children && <p className="mx-auto mt-1 max-w-sm text-slate-600">{children}</p>}
      {acao && <div className="mt-4">{acao}</div>}
    </div>
  );
}

const CORES_STATUS: Record<string, string> = {
  novo: "bg-laranja-50 text-laranja-800",
  em_analise: "bg-marinho-50 text-marinho-800",
  acao_definida: "bg-marinho-50 text-marinho-800",
  em_andamento: "bg-marinho-100 text-marinho-900",
  concluido: "bg-verde-50 text-verde-800",
  encerrado: "bg-slate-200 text-slate-700",
  aguardando: "bg-laranja-50 text-laranja-800",
  validado: "bg-verde-50 text-verde-800",
  nao_validado: "bg-slate-200 text-slate-700",
};
export const SeloStatus = ({ status }: { status: string }) => (
  <span className={`selo ${CORES_STATUS[status] ?? ""}`}>{rotulo({ ...STATUS_ATO, ...STATUS_RECONHECIMENTO }, status)}</span>
);

const CORES_RISCO: Record<string, string> = {
  baixo: "bg-slate-200 text-slate-700",
  medio: "bg-laranja-50 text-laranja-800",
  alto: "bg-laranja-700 text-white",
  critico: "bg-vermelho-700 text-white",
};
export const SeloRisco = ({ risco }: { risco: string | null }) =>
  risco ? <span className={`selo ${CORES_RISCO[risco]}`}>Risco {rotulo(RISCOS, risco).toLowerCase()}</span> : null;
export const SeloIminente = () => (
  <span className="selo bg-vermelho-700 text-white">
    <OctagonAlert size={13} aria-hidden /> Grave e iminente
  </span>
);

export function Paginacao({ pagina, total, porPagina, parametros }: { pagina: number; total: number; porPagina: number; parametros: Record<string, string | undefined> }) {
  const ultima = Math.max(1, Math.ceil(total / porPagina));
  if (ultima === 1) return null;
  const link = (p: number) => {
    const q = new URLSearchParams(Object.entries(parametros).filter(([, v]) => v) as [string, string][]);
    q.set("pagina", String(p));
    return `?${q}`;
  };
  return (
    <nav className="mt-4 flex items-center justify-between" aria-label="Páginas">
      {pagina > 1 ? <Link className="botao-claro" href={link(pagina - 1)}><ChevronLeft size={18} aria-hidden /> Anterior</Link> : <span />}
      <span className="text-sm text-slate-600">Página {pagina} de {ultima}</span>
      {pagina < ultima ? <Link className="botao-claro" href={link(pagina + 1)}>Próxima <ChevronRight size={18} aria-hidden /></Link> : <span />}
    </nav>
  );
}

/** Faixa de sinalização de obra, usada só na marca e no aviso de perigo imediato. */
export const Faixa = ({ cor = "#e8710a" }: { cor?: string }) => (
  <div aria-hidden className="h-1.5" style={{ background: `repeating-linear-gradient(-45deg, ${cor} 0 12px, #fff 12px 24px)` }} />
);
