"use client";
import { Bar, BarChart, CartesianGrid, LabelList, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { mesCurto } from "@/lib/datas";

// Par validado para daltonismo (ΔE 13,4). A cor segue o assunto em todos os gráficos.
export const COR_ATO = "#E8710A";
export const COR_ATITUDE = "#0B6B45";
const eixo = { fill: "#475569", fontSize: 13 };
const dica = { contentStyle: { borderRadius: 8, borderColor: "#cbd5e1", fontSize: 14 }, itemStyle: { color: "#1e293b" }, cursor: { fill: "#f1f5f9" } };
const legenda = (t: string) => <span style={{ color: "#1e293b", fontSize: 14 }}>{t}</span>;

function Tabela({ colunas, linhas }: { colunas: string[]; linhas: (string | number)[][] }) {
  return (
    <details className="mt-2 text-sm">
      <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-marinho-600">Ver em tabela</summary>
      <div className="overflow-x-auto"><table className="w-full text-left">
        <thead><tr className="border-b border-slate-300">{colunas.map((c, i) => <th key={c} className={`py-2 pr-3 ${i ? "text-right" : ""}`}>{c}</th>)}</tr></thead>
        <tbody>{linhas.map((l) => <tr key={l[0]} className="border-b border-slate-200">{l.map((v, i) => <td key={i} className={`py-2 pr-3 ${i ? "text-right tabular-nums" : ""}`}>{v}</td>)}</tr>)}</tbody>
      </table></div>
    </details>
  );
}

export function EvolucaoMensal({ dados }: { dados: { mes: string; atos: number; atitudes: number }[] }) {
  const d = dados.map((x) => ({ ...x, mes: mesCurto(x.mes) }));
  const props = { type: "linear" as const, strokeWidth: 2, isAnimationActive: false };
  return (
    <>
      <div className="h-64" role="img" aria-label="Evolução mensal de atos inseguros e atitudes seguras">
        <ResponsiveContainer>
          <LineChart data={d} margin={{ left: -22, right: 12, top: 8 }}>
            <CartesianGrid vertical={false} stroke="#e2e8f0" /><XAxis dataKey="mes" tick={eixo} tickLine={false} axisLine={{ stroke: "#94a3b8" }} minTickGap={16} padding={{ left: 14, right: 14 }} />
            <YAxis allowDecimals={false} tick={eixo} tickLine={false} axisLine={false} /><Tooltip {...dica} cursor={{ stroke: "#94a3b8" }} /><Legend formatter={legenda} />
            <Line {...props} dataKey="atos" name="Atos inseguros" stroke={COR_ATO} dot={{ r: 4, fill: COR_ATO, stroke: "#fff", strokeWidth: 2 }} />
            <Line {...props} dataKey="atitudes" name="Atitudes seguras" stroke={COR_ATITUDE} dot={{ r: 4, fill: COR_ATITUDE, stroke: "#fff", strokeWidth: 2 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <Tabela colunas={["Mês", "Atos inseguros", "Atitudes seguras"]} linhas={d.map((x) => [x.mes, x.atos, x.atitudes])} />
    </>
  );
}

/** Barras horizontais: nomes longos de categorias ficam legíveis no celular. */
export function BarrasCategoria({ dados, cor, rotulo }: { dados: { nome: string; n: number }[]; cor: string; rotulo: string }) {
  const visiveis = dados.slice(0, 8);
  const maior = Math.max(...visiveis.map((d) => d.n), 1);
  return (
    <>
      <ul className="space-y-2.5" aria-label={rotulo}>
        {visiveis.map((d) => (
          <li key={d.nome} title={`${d.nome}: ${d.n}`}>
            <div className="mb-1 flex justify-between gap-3 text-sm"><span>{d.nome}</span><b className="tabular-nums">{d.n}</b></div>
            <div className="h-3 rounded-r bg-slate-100"><div className="h-3 rounded-r" style={{ width: `${(d.n / maior) * 100}%`, background: cor }} /></div>
          </li>
        ))}
      </ul>
      {dados.length > 8 && <Tabela colunas={[rotulo, "Total"]} linhas={dados.map((d) => [d.nome, d.n])} />}
    </>
  );
}

export function BarrasComparadas({ dados, titulo }: { dados: { nome: string; atos: number; atitudes: number }[]; titulo: string }) {
  const maiores = [...dados].sort((a, b) => b.atos + b.atitudes - a.atos - a.atitudes).slice(0, 10);
  const curto = (t: string) => (t.length > 17 ? `${t.slice(0, 16)}…` : t);
  return (
    <>
      <div style={{ height: maiores.length * 62 + 60 }} role="img" aria-label={titulo}>
        <ResponsiveContainer>
          <BarChart data={maiores} layout="vertical" barGap={2} barSize={14} margin={{ left: 0, right: 30, top: 4 }}>
            <XAxis type="number" hide /><YAxis type="category" dataKey="nome" width={118} tick={eixo} tickFormatter={curto} tickLine={false} axisLine={{ stroke: "#94a3b8" }} />
            <Tooltip {...dica} /><Legend formatter={legenda} />
            <Bar dataKey="atos" name="Atos inseguros" fill={COR_ATO} radius={[0, 4, 4, 0]} isAnimationActive={false}><LabelList dataKey="atos" position="right" fill="#334155" fontSize={13} /></Bar>
            <Bar dataKey="atitudes" name="Atitudes seguras" fill={COR_ATITUDE} radius={[0, 4, 4, 0]} isAnimationActive={false}><LabelList dataKey="atitudes" position="right" fill="#334155" fontSize={13} /></Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <Tabela colunas={["Nome", "Atos inseguros", "Atitudes seguras"]} linhas={dados.map((d) => [d.nome, d.atos, d.atitudes])} />
    </>
  );
}
