import type { Filtro } from "@/components/filtros";
import { DATA_VALIDA } from "./datas";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Bruto = Record<string, string | string[] | undefined>;

/** Leitura segura dos parâmetros do endereço: valor fora do formato é ignorado. */
export function lerParametros(b: Bruto) {
  const txt = (k: string) => (typeof b[k] === "string" && b[k] ? (b[k] as string) : undefined);
  const quando = (r: RegExp, v?: string) => (v && r.test(v) ? v : undefined);
  return {
    txt,
    id: (k: string) => quando(UUID, txt(k)),
    data: (k: string) => { const v = quando(DATA_VALIDA, txt(k)); return v && !isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v) ? v : undefined; },
    de: <T extends object>(k: string, mapa: T) => { const v = txt(k); return v && Object.hasOwn(mapa, v) ? (v as keyof T & string) : undefined; },
    pagina: Math.min(10000, Math.max(1, Number.parseInt(txt("pagina") ?? "1") || 1)),
  };
}
/** Só aparece quando algum registro já citou outra empresa. */
export const filtroOutraEmpresa = (nomes: string[] | null): Filtro[] => (nomes?.length ? [{ nome: "outra", rotulo: "Outra empresa envolvida", opcoes: nomes.map((n) => ({ valor: n, texto: n })) }] : []);
export const ehId = (v: string) => UUID.test(v);
