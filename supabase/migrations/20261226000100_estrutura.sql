-- ATITUDE SEGURA · Estrutura das tabelas
-- Regra geral: o aplicativo só LÊ tabelas (filtradas por RLS). Toda gravação passa por
-- funções do banco que conferem permissão, para que a interface nunca seja a única barreira.

create schema if not exists privado;
revoke all on schema privado from public, anon;
grant usage on schema privado to authenticated, service_role;

create table public.empresas (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(btrim(nome)) between 2 and 120),
  cnpj text check (cnpj is null or cnpj ~ '^[0-9A-Z]{12}[0-9]{2}$'),
  permite_anonimo boolean not null default false,
  dias_alerta_prazo smallint not null default 2 check (dias_alerta_prazo between 0 and 30),
  contato_privacidade text check (char_length(contato_privacidade) <= 200),
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);
create unique index empresas_cnpj_unico on public.empresas (cnpj) where cnpj is not null;

create table public.obras (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id),
  nome text not null check (char_length(btrim(nome)) between 2 and 120),
  cidade text check (char_length(cidade) <= 120),
  contato_seguranca_nome text check (char_length(contato_seguranca_nome) <= 120),
  contato_seguranca_telefone text check (char_length(contato_seguranca_telefone) <= 30),
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  unique (id, empresa_id)
);
create index on public.obras (empresa_id);

create table public.usuarios (
  id uuid primary key references auth.users (id) on delete restrict,
  usuario text not null unique check (usuario ~ '^[a-z0-9][a-z0-9._-]{2,39}$'),
  nome text not null check (char_length(btrim(nome)) between 3 and 120),
  matricula text check (char_length(matricula) <= 40),
  funcao text check (char_length(funcao) <= 80),
  perfil text not null default 'colaborador' check (perfil in ('colaborador', 'gestor', 'admin')),
  admin_geral boolean not null default false,
  empresa_id uuid references public.empresas (id),
  obra_id uuid,
  ativo boolean not null default true,
  deve_trocar_senha boolean not null default true,
  termo_versao text,
  termo_aceito_em timestamptz,
  criado_em timestamptz not null default now(),
  foreign key (obra_id, empresa_id) references public.obras (id, empresa_id),
  constraint admin_geral_so_admin check (not admin_geral or perfil = 'admin'),
  constraint empresa_obrigatoria check (admin_geral or empresa_id is not null),
  constraint obra_do_colaborador check (perfil <> 'colaborador' or obra_id is not null)
);
create unique index usuarios_matricula_unica on public.usuarios (empresa_id, matricula) where matricula is not null;
create index on public.usuarios (obra_id);

create table public.gestor_obras (
  usuario_id uuid not null references public.usuarios (id),
  obra_id uuid not null references public.obras (id),
  primary key (usuario_id, obra_id)
);
create index on public.gestor_obras (obra_id);

create table public.atos_inseguros (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique,
  chave_envio uuid not null unique,
  empresa_id uuid not null,
  obra_id uuid not null,
  ocorrido_em timestamptz not null default now(),
  local text not null check (char_length(btrim(local)) between 2 and 160),
  categoria text not null check (categoria in (
    'altura','trabalho_quente','soldagem','movimentacao_cargas','icamento','equip_ferramentas','eletrica',
    'organizacao','epi','protecao_coletiva','maquinas','procedimentos','outros')),
  descricao text not null check (char_length(btrim(descricao)) between 5 and 2000),
  consequencia text check (char_length(consequencia) <= 500),
  -- Outra empresa envolvida (ex.: terceirizada). É só um dado do registro: não dá acesso a ninguém.
  outra_empresa text check (char_length(outra_empresa) between 2 and 120),
  risco_iminente boolean not null default false,
  anonimo boolean not null default false,
  status text not null default 'novo' check (status in (
    'novo','em_analise','acao_definida','em_andamento','concluido','encerrado')),
  classificacao text check (classificacao in ('baixo','medio','alto','critico')),
  responsavel_id uuid references public.usuarios (id),
  responsavel_nome text,
  prazo date,
  acao_corretiva text check (char_length(acao_corretiva) <= 2000),
  exige_evidencia boolean not null default false,
  concluido_em timestamptz,
  encerrado_em timestamptz,
  criado_em timestamptz not null default now(),
  foreign key (obra_id, empresa_id) references public.obras (id, empresa_id)
);
create index on public.atos_inseguros (obra_id, criado_em desc);
create index on public.atos_inseguros (empresa_id, criado_em desc);
create index on public.atos_inseguros (responsavel_id) where responsavel_id is not null;
create index on public.atos_inseguros (prazo) where status not in ('concluido','encerrado');

-- Dados que identificam pessoas ficam separados do registro, com regra de leitura mais restrita.
-- Em registro anônimo, autor_id e autor_nome são sempre nulos: a identidade não é gravada em lugar nenhum.
create table public.atos_identificacao (
  ato_id uuid primary key references public.atos_inseguros (id),
  autor_id uuid references public.usuarios (id),
  autor_nome text,
  envolvido_id uuid references public.usuarios (id),
  envolvido_nome text check (char_length(envolvido_nome) <= 120)
);
create index on public.atos_identificacao (autor_id) where autor_id is not null;

create table public.reconhecimentos (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique,
  chave_envio uuid not null unique,
  empresa_id uuid not null,
  obra_id uuid not null,
  ocorrido_em timestamptz not null default now(),
  local text not null check (char_length(btrim(local)) between 2 and 160),
  reconhecido_id uuid references public.usuarios (id),
  reconhecido_nome text not null check (char_length(btrim(reconhecido_nome)) between 3 and 120),
  reconhecido_funcao text check (char_length(reconhecido_funcao) <= 80),
  categoria text not null check (categoria in (
    'epi','altura','organizacao','prevencao','procedimentos','identificacao_riscos','lideranca','ajuda_colegas',
    'ferramentas','proatividade','outros')),
  descricao text not null check (char_length(btrim(descricao)) between 5 and 2000),
  -- Outra empresa envolvida (ex.: terceirizada). É só um dado do registro: não dá acesso a ninguém.
  outra_empresa text check (char_length(outra_empresa) between 2 and 120),
  autor_id uuid not null references public.usuarios (id),
  autor_nome text not null,
  status text not null default 'aguardando' check (status in ('aguardando','validado','nao_validado')),
  validado_por uuid references public.usuarios (id),
  validado_em timestamptz,
  motivo text check (char_length(motivo) <= 500),
  foto_publica boolean not null default false,
  criado_em timestamptz not null default now(),
  foreign key (obra_id, empresa_id) references public.obras (id, empresa_id)
);
create index on public.reconhecimentos (obra_id, criado_em desc);
create index on public.reconhecimentos (empresa_id, validado_em desc) where status = 'validado';
create index on public.reconhecimentos (autor_id);
create index on public.reconhecimentos (reconhecido_id) where reconhecido_id is not null;

create table public.fotos (
  id uuid primary key default gen_random_uuid(),
  ato_id uuid references public.atos_inseguros (id),
  reconhecimento_id uuid references public.reconhecimentos (id),
  tipo text not null default 'registro' check (tipo in ('registro','evidencia')),
  caminho text not null unique,
  criado_em timestamptz not null default now(),
  check (num_nonnulls(ato_id, reconhecimento_id) = 1)
);
create index on public.fotos (ato_id);
create index on public.fotos (reconhecimento_id);

create table public.historico (
  id bigint generated always as identity primary key,
  ato_id uuid references public.atos_inseguros (id),
  reconhecimento_id uuid references public.reconhecimentos (id),
  ator_id uuid references public.usuarios (id),
  ator_nome text,
  evento text not null,
  detalhe jsonb not null default '{}',
  comentario text check (char_length(comentario) <= 1000),
  criado_em timestamptz not null default now(),
  check (num_nonnulls(ato_id, reconhecimento_id) = 1)
);
create index on public.historico (ato_id, id);
create index on public.historico (reconhecimento_id, id);

create table public.notificacoes (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references public.usuarios (id),
  tipo text not null check (tipo in (
    'novo_ato','risco_critico','nova_atitude','acao_atribuida','prazo_proximo','acao_atrasada','acao_concluida')),
  titulo text not null,
  corpo text not null,
  link text not null,
  chave text,
  lida_em timestamptz,
  push_em timestamptz,
  criado_em timestamptz not null default now(),
  unique (usuario_id, chave)
);
create index on public.notificacoes (usuario_id, id desc);
create index on public.notificacoes (id) where push_em is null;

create table public.push_inscricoes (
  -- Só serviços de push conhecidos: o servidor envia requisições para este endereço.
  endpoint text primary key check (char_length(endpoint) <= 1000 and endpoint ~
    '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)*(push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com))/'),
  usuario_id uuid not null references public.usuarios (id),
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  criado_em timestamptz not null default now()
);
create index on public.push_inscricoes (usuario_id);

create table public.auditoria (
  id bigint generated always as identity primary key,
  tabela text not null,
  registro_id text not null,
  empresa_id uuid,
  ator_id uuid,
  ator_nome text,
  operacao text not null,
  antes jsonb,
  depois jsonb,
  criado_em timestamptz not null default now()
);
create index on public.auditoria (empresa_id, id desc);

-- Preparação para o futuro: sugestões de IA nunca alteram o registro. Ficam aqui até que um
-- profissional de Segurança do Trabalho as revise. Nada no aplicativo grava nesta tabela ainda.
create table public.analises_ia (
  id uuid primary key default gen_random_uuid(),
  ato_id uuid not null references public.atos_inseguros (id),
  modelo text not null,
  sugestao jsonb not null,
  revisao text not null default 'pendente' check (revisao in ('pendente','aceita','rejeitada')),
  revisado_por uuid references public.usuarios (id),
  revisado_em timestamptz,
  criado_em timestamptz not null default now()
);
create index on public.analises_ia (ato_id);

create table privado.contadores (
  prefixo text, ano int, ultimo int not null default 0,
  primary key (prefixo, ano)
);
