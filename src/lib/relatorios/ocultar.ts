/** O que pode ficar de fora do relatório para público externo. O relatório sempre declara o que foi omitido. */
export const OCULTAVEIS = {
  pessoas: "Nomes e funções de pessoas",
  fotos: "Fotografias",
  empresas: "Nomes de outras empresas",
  textos: "Descrições, consequências e ações corretivas",
} as const;
export type Ocultavel = keyof typeof OCULTAVEIS;

/** Troca nomes conhecidos dentro de textos livres. Apelidos e nomes incompletos escapam: por isso a tela pede revisão. */
export function mascarador(nomes: (string | null)[], marca: string) {
  const lista = [...new Set(nomes.map((n) => n?.trim() ?? "").filter((n) => n.length >= 3))].sort((a, b) => b.length - a.length);
  if (!lista.length) return (v: string) => v;
  const partes = lista.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+"));
  const r = new RegExp(`(?<![\\p{L}\\p{N}])(?:${partes.join("|")})(?![\\p{L}\\p{N}])`, "giu");
  return (v: string) => v.replace(r, marca);
}
