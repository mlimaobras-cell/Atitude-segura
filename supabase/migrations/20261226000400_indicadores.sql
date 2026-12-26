-- ATITUDE SEGURA · Indicadores. Funções "security invoker": respeitam as regras de acesso de quem consulta.

create function public.indicadores(
  p_empresa uuid default null, p_obra uuid default null, p_inicio date default null, p_fim date default null,
  p_categoria text default null, p_status text default null, p_responsavel uuid default null,
  p_outra_empresa text default null)
returns jsonb language sql stable security invoker set search_path = '' as $$
with
-- p_categoria vem como "ato:altura" ou "atitude:epi"; status e responsável só existem em atos inseguros.
atos as materialized (
  select a.*, (a.criado_em at time zone 'America/Sao_Paulo') as quando
  from public.atos_inseguros a
  where (select privado.meu_id()) is not null
    and a.obra_id in (select privado.obras_geridas())
    and (p_empresa is null or a.empresa_id = p_empresa) and (p_obra is null or a.obra_id = p_obra)
    and (p_inicio is null or a.criado_em >= (p_inicio::timestamp at time zone 'America/Sao_Paulo'))
    and (p_fim is null or a.criado_em < ((p_fim + 1)::timestamp at time zone 'America/Sao_Paulo'))
    and (p_categoria is null or 'ato:' || a.categoria = p_categoria)
    and (p_status is null or a.status = p_status)
    and (p_responsavel is null or a.responsavel_id = p_responsavel)
    and (p_outra_empresa is null or a.outra_empresa = p_outra_empresa)),
recs as materialized (
  select r.*, (r.criado_em at time zone 'America/Sao_Paulo') as quando
  from public.reconhecimentos r
  where r.obra_id in (select privado.obras_geridas()) and r.status <> 'nao_validado'
    and p_status is null and p_responsavel is null
    and (p_empresa is null or r.empresa_id = p_empresa) and (p_obra is null or r.obra_id = p_obra)
    and (p_inicio is null or r.criado_em >= (p_inicio::timestamp at time zone 'America/Sao_Paulo'))
    and (p_fim is null or r.criado_em < ((p_fim + 1)::timestamp at time zone 'America/Sao_Paulo'))
    and (p_categoria is null or 'atitude:' || r.categoria = p_categoria)
    and (p_outra_empresa is null or r.outra_empresa = p_outra_empresa)),
todos as (
  select 'ato' tipo, empresa_id, obra_id, outra_empresa, quando from atos
  union all select 'atitude', empresa_id, obra_id, outra_empresa, quando from recs),
autores as (
  select i.autor_id, i.autor_nome, 1 ato, 0 atitude from atos a join public.atos_identificacao i on i.ato_id = a.id where i.autor_id is not null
  union all select r.autor_id, r.autor_nome, 0, 1 from recs r)
select jsonb_build_object(
  'atos', (select count(*) from atos),
  'atitudes', (select count(*) from recs),
  'atitudes_validadas', (select count(*) from recs where status = 'validado'),
  'criticos_abertos', (select count(*) from atos where status not in ('concluido','encerrado') and (classificacao = 'critico' or (classificacao is null and risco_iminente))),
  'aguardando_analise', (select count(*) from atos where status in ('novo','em_analise')),
  'acoes_pendentes', (select count(*) from atos where status in ('acao_definida','em_andamento')),
  'acoes_atrasadas', (select count(*) from atos where status in ('acao_definida','em_andamento') and prazo < (now() at time zone 'America/Sao_Paulo')::date),
  'acoes_concluidas', (select count(*) from atos where concluido_em is not null),
  'dias_tratativa', (select round((avg(extract(epoch from concluido_em - criado_em)) / 86400)::numeric, 1) from atos where concluido_em is not null),
  'anonimos', (select count(*) from atos where anonimo),
  'participantes', (select count(distinct autor_id) from autores),
  'por_status', coalesce((select jsonb_object_agg(status, n) from (select status, count(*) n from atos group by 1) x), '{}'),
  'por_risco', coalesce((select jsonb_object_agg(c, n) from (select coalesce(classificacao, 'sem') c, count(*) n from atos group by 1) x), '{}'),
  'categorias_ato', coalesce((select jsonb_agg(x order by n desc, categoria) from (select categoria, count(*) n from atos group by 1) x), '[]'),
  'categorias_atitude', coalesce((select jsonb_agg(x order by n desc, categoria) from (select categoria, count(*) n from recs group by 1) x), '[]'),
  'por_obra', coalesce((select jsonb_agg(x order by nome) from (
     select o.nome, count(*) filter (where t.tipo = 'ato') atos, count(*) filter (where t.tipo = 'atitude') atitudes
     from todos t join public.obras o on o.id = t.obra_id group by o.id, o.nome) x), '[]'),
  'por_empresa', coalesce((select jsonb_agg(x order by nome) from (
     select e.nome, count(*) filter (where t.tipo = 'ato') atos, count(*) filter (where t.tipo = 'atitude') atitudes
     from todos t join public.empresas e on e.id = t.empresa_id group by e.id, e.nome) x), '[]'),
  'por_outra_empresa', coalesce((select jsonb_agg(x order by lower(nome)) from (
     select outra_empresa nome, count(*) filter (where tipo = 'ato') atos, count(*) filter (where tipo = 'atitude') atitudes
     from todos where outra_empresa is not null group by 1) x), '[]'),
  -- Quem REGISTROU (nunca quem se envolveu), em ordem alfabética, sem posição nem anônimos.
  'por_colaborador', coalesce((select jsonb_agg(x order by nome) from (
     select max(autor_nome) nome, sum(ato) atos, sum(atitude) atitudes from autores group by autor_id) x), '[]'),
  'mensal', coalesce((select jsonb_agg(x order by mes) from (
     select to_char(m, 'YYYY-MM') mes,
       (select count(*) from todos t where t.tipo = 'ato' and date_trunc('month', t.quando) = m) atos,
       (select count(*) from todos t where t.tipo = 'atitude' and date_trunc('month', t.quando) = m) atitudes
     from generate_series((select date_trunc('month', min(quando)) from todos), (select date_trunc('month', max(quando)) from todos), interval '1 month') m) x), '[]'))
$$;

create function public.destaques(p_obra uuid default null, p_dias int default 90)
returns jsonb language sql stable security invoker set search_path = '' as $$
with v as materialized (
  select r.*, o.nome obra from public.reconhecimentos r join public.obras o on o.id = r.obra_id
  where r.status = 'validado' and r.empresa_id in (select privado.empresas_visiveis())
    and r.validado_em >= now() - make_interval(days => least(p_dias, 366)) and (p_obra is null or r.obra_id = p_obra)),
pessoas as (
  select obra_id, obra, coalesce(reconhecido_id::text, lower(reconhecido_nome)) chave, max(reconhecido_nome) nome, max(reconhecido_funcao) funcao,
    count(*) n, array_agg(distinct categoria) categorias
  from v group by 1, 2, 3)
select jsonb_build_object(
  'pessoas', coalesce((select jsonb_agg(jsonb_build_object('nome', nome, 'funcao', funcao, 'obra', obra, 'n', n, 'categorias', categorias) order by n desc, nome)
     from (select * from pessoas order by n desc, nome limit 8) x), '[]'),
  'por_obra', coalesce((select jsonb_agg(jsonb_build_object('obra', obra, 'n', n, 'nomes', nomes) order by obra) from (
     select obra, sum(n) n, (array_agg(nome order by n desc, nome))[1:3] nomes from pessoas group by obra_id, obra) x), '[]'))
$$;

revoke execute on function public.indicadores, public.destaques from public, anon;
grant execute on function public.indicadores, public.destaques to authenticated;
