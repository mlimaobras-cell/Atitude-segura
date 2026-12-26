type ErroBanco = { code?: string; message?: string } | null;

/** Mensagens P0001 são escritas por nós, no banco, para o usuário. As demais são técnicas e não devem aparecer. */
export function mensagemDeErro(erro: ErroBanco): string {
  if (erro?.code === "P0001" && erro.message) return erro.message;
  if (erro?.code === "23505") return "Já existe um cadastro com esses dados (usuário, matrícula ou CNPJ repetido).";
  if (erro?.code === "23514" || erro?.code === "23502") return "Confira os campos: há algum dado incompleto ou inválido.";
  console.error("Erro no banco:", erro?.code);
  return "Não foi possível concluir. Tente novamente em instantes.";
}

export type Resultado = { erro?: string; ok?: boolean };
