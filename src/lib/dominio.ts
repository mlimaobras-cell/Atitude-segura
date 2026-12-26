/** Vocabulário do aplicativo. As chaves são as mesmas gravadas no banco. */

export const CATEGORIAS_ATO = {
  altura: "Trabalho em altura",
  trabalho_quente: "Trabalho a quente",
  soldagem: "Soldagem",
  movimentacao_cargas: "Movimentação de cargas",
  icamento: "Içamento",
  equip_ferramentas: "Equipamentos e ferramentas",
  eletrica: "Instalações elétricas",
  organizacao: "Organização e limpeza",
  epi: "Uso inadequado de EPI",
  protecao_coletiva: "Proteção coletiva",
  maquinas: "Máquinas e equipamentos",
  procedimentos: "Procedimentos operacionais",
  outros: "Outros",
} as const;

export const CATEGORIAS_ATITUDE = {
  epi: "Uso correto dos EPIs",
  altura: "Trabalho seguro em altura",
  organizacao: "Organização e limpeza",
  prevencao: "Prevenção de acidentes",
  procedimentos: "Cumprimento de procedimentos",
  identificacao_riscos: "Identificação de riscos",
  lideranca: "Liderança em segurança",
  ajuda_colegas: "Ajuda e orientação aos colegas",
  ferramentas: "Uso correto de ferramentas e equipamentos",
  proatividade: "Atitude proativa",
  outros: "Outros",
} as const;

const prefixar = (p: string, m: Record<string, string>) => Object.fromEntries(Object.entries(m).map(([k, v]) => [`${p}:${k}`, v]));
/** Nos filtros que juntam os dois tipos, a categoria leva o tipo na frente: "ato:epi" é diferente de "atitude:epi". */
export const FILTRO_CATEGORIA_ATO = prefixar("ato", CATEGORIAS_ATO);
export const FILTRO_CATEGORIA_ATITUDE = prefixar("atitude", CATEGORIAS_ATITUDE);

export const CONSEQUENCIAS = [
  "Queda de pessoa",
  "Queda de material",
  "Choque elétrico",
  "Queimadura ou incêndio",
  "Corte ou perfuração",
  "Esmagamento",
  "Atropelamento",
  "Lesão nos olhos",
];

export const STATUS_ATO = {
  novo: "Novo registro",
  em_analise: "Em análise",
  acao_definida: "Ação corretiva definida",
  em_andamento: "Em andamento",
  concluido: "Concluído",
  encerrado: "Encerrado",
} as const;
export type StatusAto = keyof typeof STATUS_ATO;

/** Espelha privado.transicao_valida (o banco é quem decide; aqui só montamos as opções da tela). */
export const TRANSICOES: Record<StatusAto, StatusAto[]> = {
  novo: ["em_analise", "acao_definida", "encerrado"],
  em_analise: ["acao_definida", "encerrado"],
  acao_definida: ["em_andamento", "concluido", "em_analise"],
  em_andamento: ["concluido", "acao_definida"],
  concluido: ["encerrado", "em_andamento"],
  encerrado: ["em_analise"],
};

export const RISCOS = { baixo: "Baixo", medio: "Médio", alto: "Alto", critico: "Crítico" } as const;

export const STATUS_RECONHECIMENTO = {
  aguardando: "Aguardando validação",
  validado: "Validado",
  nao_validado: "Não validado",
} as const;

export const PERFIS = {
  colaborador: "Colaborador",
  gestor: "Gestor da obra",
  admin: "Administrador / Segurança do Trabalho",
} as const;
export type Perfil = keyof typeof PERFIS;

export const VERSAO_TERMO = "2026-12";
export const MAX_FOTOS = 3;

export const rotulo = (mapa: Record<string, string>, chave: string | null | undefined) => (chave ? (mapa[chave] ?? chave) : "—");

/** O Supabase Auth exige e-mail. O domínio ".invalid" é reservado e nunca recebe mensagens. */
export const emailDoUsuario = (usuario: string) => `${usuario.trim().toLowerCase()}@usuarios.atitudesegura.invalid`;
export const USUARIO_VALIDO = /^[a-z0-9][a-z0-9._-]{2,39}$/;
