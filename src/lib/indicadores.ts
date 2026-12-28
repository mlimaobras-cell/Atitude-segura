import "server-only";
import { clienteUsuario } from "./supabase/servidor";

type Par = { nome: string; atos: number; atitudes: number };
export type Indicadores = {
  atos: number; atitudes: number; atitudes_validadas: number; criticos_abertos: number; aguardando_analise: number;
  acoes_pendentes: number; acoes_atrasadas: number; acoes_concluidas: number; dias_tratativa: number | null; anonimos: number; participantes: number;
  por_status: Record<string, number>; por_risco: Record<string, number>;
  categorias_ato: { categoria: string; n: number }[]; categorias_atitude: { categoria: string; n: number }[];
  por_obra: Par[]; por_empresa: Par[]; por_outra_empresa: Par[]; por_colaborador: Par[]; mensal: { mes: string; atos: number; atitudes: number }[];
};
export type FiltroIndicadores = { empresa?: string; obra?: string; inicio?: string; fim?: string; categoria?: string; status?: string; responsavel?: string; outra?: string };

export async function buscarIndicadores(f: FiltroIndicadores): Promise<Indicadores> {
  const db = await clienteUsuario();
  const { data, error } = await db.rpc("indicadores", {
    p_empresa: f.empresa, p_obra: f.obra, p_inicio: f.inicio, p_fim: f.fim, p_categoria: f.categoria, p_status: f.status, p_responsavel: f.responsavel, p_outra_empresa: f.outra,
  });
  if (error) throw new Error("Falha ao calcular indicadores.");
  return data as unknown as Indicadores;
}
