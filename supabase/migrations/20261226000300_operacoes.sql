-- ATITUDE SEGURA · Operações de gravação e notificações
-- Mensagens de erro com código P0001 são escritas para o usuário final.

create function privado.eu() returns public.usuarios
language plpgsql stable security definer set search_path = '' as $$
declare u public.usuarios;
begin
  select * into u from public.usuarios x where x.id = auth.uid() and x.ativo;
  if not found then raise exception 'Acesso não autorizado.'; end if;
  return u;
end $$;

create function privado.proximo_numero(p_prefixo text) returns text
language sql volatile security definer set search_path = '' as $$
  insert into privado.contadores as c (prefixo, ano, ultimo)
  values (p_prefixo, extract(year from now() at time zone 'America/Sao_Paulo')::int, 1)
  on conflict (prefixo, ano) do update set ultimo = c.ultimo + 1
  returning p_prefixo || '-' || ano || '-' || lpad(ultimo::text, 6, '0')
$$;

create function privado.notificar(p_usuarios uuid[], p_tipo text, p_titulo text, p_corpo text, p_link text, p_chave text default null)
returns void language sql volatile security definer set search_path = '' as $$
  insert into public.notificacoes (usuario_id, tipo, titulo, corpo, link, chave)
  select distinct u.id, p_tipo, p_titulo, p_corpo, p_link, p_chave
  from public.usuarios u where u.id = any (p_usuarios) and u.ativo
  on conflict (usuario_id, chave) do nothing
$$;

create function privado.gestores_da_obra(p_obra uuid) returns uuid[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(u.id), '{}')
  from public.usuarios u join public.obras o on o.id = p_obra
  where u.ativo and (
    (u.perfil = 'gestor' and exists (select 1 from public.gestor_obras g where g.usuario_id = u.id and g.obra_id = o.id))
    or (u.perfil = 'admin' and (u.admin_geral or u.empresa_id = o.empresa_id)))
$$;

-- Lista reduzida (nome e função) para escolher um colega no formulário.
create function public.pessoas_da_obra(p_obra uuid) returns table (id uuid, nome text, funcao text)
language sql stable security definer set search_path = '' as $$
  select u.id, u.nome, u.funcao from public.usuarios u
  where u.ativo and p_obra in (select privado.obras_registro())
    and (u.obra_id = p_obra or exists (select 1 from public.gestor_obras g where g.usuario_id = u.id and g.obra_id = p_obra))
  order by u.nome
$$;

create function public.responsaveis_da_obra(p_obra uuid) returns table (id uuid, nome text, funcao text)
language sql stable security definer set search_path = '' as $$
  select u.id, u.nome, u.funcao from public.usuarios u
  where u.ativo and p_obra in (select privado.obras_geridas())
    and (u.obra_id = p_obra or u.id = any (privado.gestores_da_obra(p_obra)))
  order by u.nome
$$;

create function public.obras_para_registro() returns table (id uuid, nome text, empresa_id uuid, empresa_nome text, permite_anonimo boolean, contato_nome text, contato_telefone text)
language sql stable security definer set search_path = '' as $$
  select o.id, o.nome, e.id, e.nome, e.permite_anonimo, o.contato_seguranca_nome, o.contato_seguranca_telefone
  from public.obras o join public.empresas e on e.id = o.empresa_id
  where o.id in (select privado.obras_registro()) order by e.nome, o.nome
$$;

-- Nomes de outras empresas já usados nos registros: sugestões do formulário e opções dos filtros.
create function public.outras_empresas() returns setof text
language sql stable security definer set search_path = '' as $$
  select x.nome from (
    select a.outra_empresa nome from public.atos_inseguros a where a.empresa_id in (select privado.empresas_visiveis())
    union select r.outra_empresa from public.reconhecimentos r where r.empresa_id in (select privado.empresas_visiveis())) x
  where x.nome is not null order by lower(x.nome)
$$;

-- Reaproveita a grafia já usada ("montadora x" vira "Montadora X"), para o filtro não se dividir.
create function privado.nome_outra_empresa(p_empresa uuid, p_nome text) returns text
language plpgsql stable security definer set search_path = '' as $$
declare v text := nullif(btrim(regexp_replace(p_nome, '\s+', ' ', 'g')), '');
begin
  if v is null or exists (select 1 from public.empresas e where e.id = p_empresa and lower(e.nome) = lower(v)) then return null; end if;
  if char_length(v) not between 2 and 120 then raise exception 'Informe o nome da empresa com 2 a 120 letras.'; end if;
  return coalesce(
    (select a.outra_empresa from public.atos_inseguros a where a.empresa_id = p_empresa and lower(a.outra_empresa) = lower(v) limit 1),
    (select r.outra_empresa from public.reconhecimentos r where r.empresa_id = p_empresa and lower(r.outra_empresa) = lower(v) limit 1), v);
end $$;

create function public.criar_ato_inseguro(
  p_chave uuid, p_obra uuid, p_local text, p_categoria text, p_descricao text, p_consequencia text default null,
  p_envolvido_id uuid default null, p_envolvido_nome text default null, p_risco_iminente boolean default false,
  p_anonimo boolean default false, p_outra_empresa text default null)
returns table (id uuid, numero text, repetido boolean)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_eu public.usuarios := privado.eu();
  v_obra public.obras; v_id uuid; v_numero text; v_env_nome text := nullif(btrim(p_envolvido_nome), '');
begin
  -- Reenvio por falha de conexão: devolve o mesmo registro, sem duplicar.
  select a.id, a.numero into v_id, v_numero from public.atos_inseguros a where a.chave_envio = p_chave;
  if found then return query select v_id, v_numero, true; return; end if;

  select * into v_obra from public.obras o where o.id = p_obra and o.id in (select privado.obras_registro());
  if not found then raise exception 'Você não pode registrar nesta obra.'; end if;
  if p_anonimo and not (select e.permite_anonimo from public.empresas e where e.id = v_obra.empresa_id) then
    raise exception 'Esta empresa não permite registro anônimo.';
  end if;
  if p_envolvido_id is not null then
    select p.nome into v_env_nome from public.pessoas_da_obra(p_obra) p where p.id = p_envolvido_id;
    if not found then raise exception 'Colaborador não encontrado nesta obra.'; end if;
  end if;

  v_numero := privado.proximo_numero('AI');
  insert into public.atos_inseguros (numero, chave_envio, empresa_id, obra_id, local, categoria, descricao, consequencia, risco_iminente, anonimo, outra_empresa)
  values (v_numero, p_chave, v_obra.empresa_id, v_obra.id, btrim(p_local), p_categoria, btrim(p_descricao),
    nullif(btrim(p_consequencia), ''), coalesce(p_risco_iminente, false), coalesce(p_anonimo, false),
    privado.nome_outra_empresa(v_obra.empresa_id, p_outra_empresa))
  returning atos_inseguros.id into v_id;

  if not coalesce(p_anonimo, false) or v_env_nome is not null then
    insert into public.atos_identificacao (ato_id, autor_id, autor_nome, envolvido_id, envolvido_nome)
    values (v_id, case when not coalesce(p_anonimo, false) then v_eu.id end,
      case when not coalesce(p_anonimo, false) then v_eu.nome end, p_envolvido_id, v_env_nome);
  end if;

  -- O histórico de criação nunca leva o autor: o responsável pela correção também lê o histórico.
  insert into public.historico (ato_id, evento) values (v_id, 'criado');

  -- Todos os gestores recebem, inclusive se um deles for o autor. Excluí-lo revelaria quem registrou.
  if p_risco_iminente then
    perform privado.notificar(privado.gestores_da_obra(p_obra), 'risco_critico', 'Risco grave e iminente',
      v_numero || ' em ' || v_obra.nome || '. Intervenção imediata necessária.', '/atos/' || v_id);
  else
    perform privado.notificar(privado.gestores_da_obra(p_obra), 'novo_ato', 'Novo ato inseguro registrado',
      v_numero || ' em ' || v_obra.nome || '. Aguardando análise.', '/atos/' || v_id);
  end if;
  return query select v_id, v_numero, false;
end $$;

create function public.criar_reconhecimento(
  p_chave uuid, p_obra uuid, p_local text, p_categoria text, p_descricao text,
  p_reconhecido_id uuid default null, p_reconhecido_nome text default null, p_reconhecido_funcao text default null, p_outra_empresa text default null)
returns table (id uuid, numero text, repetido boolean)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_eu public.usuarios := privado.eu();
  v_obra public.obras; v_id uuid; v_numero text;
  v_nome text := btrim(p_reconhecido_nome); v_funcao text := nullif(btrim(p_reconhecido_funcao), '');
begin
  select r.id, r.numero into v_id, v_numero from public.reconhecimentos r where r.chave_envio = p_chave;
  if found then return query select v_id, v_numero, true; return; end if;
  select * into v_obra from public.obras o where o.id = p_obra and o.id in (select privado.obras_registro());
  if not found then raise exception 'Você não pode registrar nesta obra.'; end if;
  if p_reconhecido_id = v_eu.id then raise exception 'O reconhecimento deve ser para outra pessoa.'; end if;
  if p_reconhecido_id is not null then
    select p.nome, coalesce(v_funcao, p.funcao) into v_nome, v_funcao from public.pessoas_da_obra(p_obra) p where p.id = p_reconhecido_id;
    if not found then raise exception 'Colaborador não encontrado nesta obra.'; end if;
  end if;
  if coalesce(char_length(v_nome), 0) < 3 then raise exception 'Informe quem merece o reconhecimento.'; end if;

  v_numero := privado.proximo_numero('AS');
  insert into public.reconhecimentos (numero, chave_envio, empresa_id, obra_id, local, categoria, descricao,
    reconhecido_id, reconhecido_nome, reconhecido_funcao, outra_empresa, autor_id, autor_nome)
  values (v_numero, p_chave, v_obra.empresa_id, v_obra.id, btrim(p_local), p_categoria, btrim(p_descricao),
    p_reconhecido_id, v_nome, v_funcao, privado.nome_outra_empresa(v_obra.empresa_id, p_outra_empresa), v_eu.id, v_eu.nome)
  returning reconhecimentos.id into v_id;
  insert into public.historico (reconhecimento_id, ator_id, ator_nome, evento) values (v_id, v_eu.id, v_eu.nome, 'criado');
  perform privado.notificar(privado.gestores_da_obra(p_obra), 'nova_atitude', 'Nova atitude segura',
    v_numero || ' em ' || v_obra.nome || '. Aguardando validação.', '/reconhecimentos/' || v_id);
  return query select v_id, v_numero, false;
end $$;

create function public.validar_reconhecimento(p_id uuid, p_aprovar boolean, p_motivo text default null, p_foto_publica boolean default false)
returns void language plpgsql security definer set search_path = '' as $$
declare v_eu public.usuarios := privado.eu(); r public.reconhecimentos;
begin
  select * into r from public.reconhecimentos x where x.id = p_id and x.obra_id in (select privado.obras_geridas()) for update;
  if not found then raise exception 'Registro não encontrado.'; end if;
  if r.reconhecido_id = v_eu.id then raise exception 'Outra pessoa deve validar um reconhecimento feito a você.'; end if;
  if not p_aprovar and coalesce(btrim(p_motivo), '') = '' then raise exception 'Informe o motivo.'; end if;
  update public.reconhecimentos set
    status = case when p_aprovar then 'validado' else 'nao_validado' end,
    validado_por = v_eu.id, validado_em = now(),
    motivo = nullif(btrim(p_motivo), ''), foto_publica = p_aprovar and coalesce(p_foto_publica, false)
  where id = p_id;
  insert into public.historico (reconhecimento_id, ator_id, ator_nome, evento, comentario)
  values (p_id, v_eu.id, v_eu.nome, case when p_aprovar then 'validado' else 'nao_validado' end, nullif(btrim(p_motivo), ''));
  if p_aprovar and r.status <> 'validado' then
    perform privado.notificar(array[r.reconhecido_id], 'nova_atitude', 'Você foi reconhecido!',
      'Sua atitude segura em ' || (select o.nome from public.obras o where o.id = r.obra_id) || ' foi destacada.', '/destaques', 'reconhecido:' || p_id);
  end if;
end $$;

-- Transições permitidas no tratamento de um ato inseguro.
create function privado.transicao_valida(p_de text, p_para text) returns boolean
language sql immutable set search_path = '' as $$
  select p_de = p_para or (p_de, p_para) in (
    ('novo','em_analise'), ('novo','acao_definida'), ('novo','encerrado'),
    ('em_analise','acao_definida'), ('em_analise','encerrado'),
    ('acao_definida','em_andamento'), ('acao_definida','concluido'), ('acao_definida','em_analise'),
    ('em_andamento','concluido'), ('em_andamento','acao_definida'),
    ('concluido','encerrado'), ('concluido','em_andamento'),
    ('encerrado','em_analise'))
$$;

create function privado.aplicar_status(p_ato public.atos_inseguros, p_status text, p_eu public.usuarios, p_comentario text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_obra text; v_autor uuid;
begin
  if not privado.transicao_valida(p_ato.status, p_status) then
    raise exception 'Mudança de status não permitida.';
  end if;
  if p_status in ('acao_definida','em_andamento','concluido')
     and (p_ato.classificacao is null or p_ato.responsavel_id is null or p_ato.prazo is null or coalesce(p_ato.acao_corretiva, '') = '') then
    raise exception 'Defina classificação, responsável, prazo e ação corretiva antes de avançar.';
  end if;
  if p_status = 'concluido' and p_ato.status <> 'concluido' and p_ato.exige_evidencia
     and not exists (select 1 from public.fotos f where f.ato_id = p_ato.id and f.tipo = 'evidencia') then
    raise exception 'Anexe a foto da correção antes de concluir.';
  end if;
  if (p_ato.status, p_status) in (('novo','encerrado'), ('em_analise','encerrado'), ('concluido','em_andamento'), ('encerrado','em_analise'))
     and p_comentario is null then
    raise exception 'Escreva um comentário explicando o motivo.';
  end if;
  update public.atos_inseguros set status = p_status,
    concluido_em = case when p_status = 'concluido' then coalesce(concluido_em, now()) when p_status = 'encerrado' then concluido_em end,
    encerrado_em = case when p_status = 'encerrado' then coalesce(encerrado_em, now()) end
  where id = p_ato.id;
  if p_ato.status <> p_status then
    insert into public.historico (ato_id, ator_id, ator_nome, evento, detalhe, comentario)
    values (p_ato.id, p_eu.id, p_eu.nome, 'status', jsonb_build_object('de', p_ato.status, 'para', p_status), p_comentario);
  elsif p_comentario is not null then
    insert into public.historico (ato_id, ator_id, ator_nome, evento, comentario) values (p_ato.id, p_eu.id, p_eu.nome, 'comentario', p_comentario);
  end if;
  if p_status = 'concluido' and p_ato.status <> 'concluido' then
    select o.nome into v_obra from public.obras o where o.id = p_ato.obra_id;
    select i.autor_id into v_autor from public.atos_identificacao i where i.ato_id = p_ato.id;
    perform privado.notificar(privado.gestores_da_obra(p_ato.obra_id) || v_autor, 'acao_concluida', 'Ação corretiva concluída',
      p_ato.numero || ' em ' || v_obra || '.', '/atos/' || p_ato.id);
  end if;
end $$;

-- Tratativa completa: gestor da obra ou administrador.
create function public.tratar_ato(
  p_ato uuid, p_status text, p_classificacao text default null, p_responsavel uuid default null, p_prazo date default null,
  p_acao text default null, p_exige_evidencia boolean default false, p_comentario text default null,
  p_outra_empresa text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_eu public.usuarios := privado.eu(); a public.atos_inseguros; n public.atos_inseguros; v_obra text;
  v_mudou jsonb := '{}'; v_com text := nullif(btrim(p_comentario), '');
begin
  select * into a from public.atos_inseguros x where x.id = p_ato and x.obra_id in (select privado.obras_geridas()) for update;
  if not found then raise exception 'Registro não encontrado.'; end if;
  n := a;
  n.classificacao := p_classificacao; n.responsavel_id := p_responsavel; n.prazo := p_prazo;
  n.acao_corretiva := nullif(btrim(p_acao), ''); n.exige_evidencia := coalesce(p_exige_evidencia, false);
  n.outra_empresa := privado.nome_outra_empresa(a.empresa_id, p_outra_empresa);
  if p_responsavel is distinct from a.responsavel_id then
    n.responsavel_nome := null;
    if p_responsavel is not null then
      select r.nome into n.responsavel_nome from public.responsaveis_da_obra(a.obra_id) r where r.id = p_responsavel;
      if not found then raise exception 'O responsável precisa estar ativo nesta obra.'; end if;
    end if;
  end if;
  if p_prazo is distinct from a.prazo and p_prazo < (now() at time zone 'America/Sao_Paulo')::date then
    raise exception 'O prazo não pode estar no passado.';
  end if;
  if n.classificacao is distinct from a.classificacao then v_mudou := v_mudou || jsonb_build_object('classificacao', n.classificacao); end if;
  if n.responsavel_id is distinct from a.responsavel_id then v_mudou := v_mudou || jsonb_build_object('responsavel', n.responsavel_nome); end if;
  if n.prazo is distinct from a.prazo then v_mudou := v_mudou || jsonb_build_object('prazo', n.prazo); end if;
  if n.acao_corretiva is distinct from a.acao_corretiva then v_mudou := v_mudou || jsonb_build_object('acao', n.acao_corretiva); end if;
  if n.exige_evidencia is distinct from a.exige_evidencia then v_mudou := v_mudou || jsonb_build_object('exige_evidencia', n.exige_evidencia); end if;
  if n.outra_empresa is distinct from a.outra_empresa then v_mudou := v_mudou || jsonb_build_object('outra_empresa', n.outra_empresa); end if;
  if v_mudou <> '{}' then
    if a.status in ('concluido','encerrado') then raise exception 'Reabra o registro antes de mudar a tratativa.'; end if;
    update public.atos_inseguros set classificacao = n.classificacao, responsavel_id = n.responsavel_id, responsavel_nome = n.responsavel_nome,
      prazo = n.prazo, acao_corretiva = n.acao_corretiva, exige_evidencia = n.exige_evidencia, outra_empresa = n.outra_empresa where id = a.id;
    insert into public.historico (ato_id, ator_id, ator_nome, evento, detalhe) values (a.id, v_eu.id, v_eu.nome, 'tratativa', v_mudou);
  end if;
  perform privado.aplicar_status(n, p_status, v_eu, v_com);

  select o.nome into v_obra from public.obras o where o.id = a.obra_id;
  if n.classificacao = 'critico' and a.classificacao is distinct from 'critico' then
    perform privado.notificar(privado.gestores_da_obra(a.obra_id), 'risco_critico', 'Registro classificado como risco crítico',
      a.numero || ' em ' || v_obra || '.', '/atos/' || a.id);
  end if;
  if n.responsavel_id is not null and n.responsavel_id is distinct from a.responsavel_id then
    perform privado.notificar(array[n.responsavel_id], 'acao_atribuida', 'Você é responsável por uma ação corretiva',
      a.numero || ' em ' || v_obra || coalesce('. Prazo: ' || to_char(n.prazo, 'DD/MM/YYYY'), '') || '.', '/atos/' || a.id);
  end if;
end $$;

-- Andamento: o responsável designado pode iniciar, comentar e concluir.
create function public.atualizar_andamento(p_ato uuid, p_status text, p_comentario text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare v_eu public.usuarios := privado.eu(); a public.atos_inseguros;
begin
  select * into a from public.atos_inseguros x where x.id = p_ato and x.responsavel_id = v_eu.id for update;
  if not found then raise exception 'Registro não encontrado.'; end if;
  if a.status not in ('acao_definida','em_andamento') or p_status not in (a.status, 'em_andamento', 'concluido') then
    raise exception 'Mudança de status não permitida.';
  end if;
  perform privado.aplicar_status(a, p_status, v_eu, nullif(btrim(p_comentario), ''));
end $$;

create function public.pode_enviar_evidencia(p_ato uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.atos_inseguros a where a.id = p_ato
    and a.status in ('acao_definida','em_andamento')
    and (a.responsavel_id = privado.meu_id() or a.obra_id in (select privado.obras_geridas())))
$$;

-- Só o servidor chama: o caminho do arquivo define quem poderá vê-lo.
create function public.vincular_foto(p_ato uuid, p_reconhecimento uuid, p_tipo text, p_caminho text, p_ator uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.fotos f where f.tipo = p_tipo
      and (f.ato_id = p_ato or f.reconhecimento_id = p_reconhecimento)) >= 6 then
    raise exception 'Limite de fotos atingido.';
  end if;
  insert into public.fotos (ato_id, reconhecimento_id, tipo, caminho) values (p_ato, p_reconhecimento, p_tipo, p_caminho);
  if p_tipo = 'evidencia' then
    insert into public.historico (ato_id, ator_id, ator_nome, evento)
    values (p_ato, p_ator, (select u.nome from public.usuarios u where u.id = p_ator), 'evidencia');
  end if;
end $$;

-- Cadastros -------------------------------------------------------------------
create function public.salvar_empresa(p_id uuid, p_nome text, p_cnpj text, p_permite_anonimo boolean, p_dias_alerta int, p_contato_privacidade text, p_ativo boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  perform privado.eu();
  if p_id is null then
    if not privado.eu_admin_geral() then raise exception 'Apenas o administrador geral cadastra empresas.'; end if;
    insert into public.empresas (nome, cnpj, permite_anonimo, dias_alerta_prazo, contato_privacidade, ativo)
    values (btrim(p_nome), nullif(p_cnpj, ''), p_permite_anonimo, p_dias_alerta, nullif(btrim(p_contato_privacidade), ''), p_ativo) returning id into v;
  else
    if p_id not in (select privado.empresas_administradas()) then raise exception 'Você não administra esta empresa.'; end if;
    if not privado.eu_admin_geral() and not p_ativo then raise exception 'Apenas o administrador geral desativa empresas.'; end if;
    update public.empresas set nome = btrim(p_nome), cnpj = nullif(p_cnpj, ''), permite_anonimo = p_permite_anonimo,
      dias_alerta_prazo = p_dias_alerta, contato_privacidade = nullif(btrim(p_contato_privacidade), ''), ativo = p_ativo
    where id = p_id returning id into v;
  end if;
  return v;
end $$;

create function public.salvar_obra(p_id uuid, p_empresa uuid, p_nome text, p_cidade text, p_contato_nome text, p_contato_telefone text, p_ativo boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  perform privado.eu();
  if p_empresa not in (select privado.empresas_administradas()) then raise exception 'Você não administra esta empresa.'; end if;
  if p_id is null then
    insert into public.obras (empresa_id, nome, cidade, contato_seguranca_nome, contato_seguranca_telefone, ativo)
    values (p_empresa, btrim(p_nome), nullif(btrim(p_cidade), ''), nullif(btrim(p_contato_nome), ''), nullif(btrim(p_contato_telefone), ''), p_ativo) returning id into v;
  else
    update public.obras set nome = btrim(p_nome), cidade = nullif(btrim(p_cidade), ''),
      contato_seguranca_nome = nullif(btrim(p_contato_nome), ''), contato_seguranca_telefone = nullif(btrim(p_contato_telefone), ''), ativo = p_ativo
    where id = p_id and empresa_id = p_empresa returning id into v;
    if v is null then raise exception 'Obra não encontrada.'; end if;
  end if;
  return v;
end $$;

-- O usuário atual pode administrar esta conta? (redefinir senha, editar, desativar)
create function public.posso_administrar_usuario(p_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.usuarios u where u.id = p_id and u.id <> auth.uid()
    and (privado.eu_admin_geral() or (not u.admin_geral and u.empresa_id in (select privado.empresas_administradas()))))
$$;

create function public.salvar_usuario(
  p_id uuid, p_usuario text, p_nome text, p_matricula text, p_funcao text, p_perfil text, p_admin_geral boolean,
  p_empresa uuid, p_obra uuid, p_obras_geridas uuid[], p_ativo boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare v_eu public.usuarios := privado.eu(); v_atual public.usuarios; v_novo boolean;
begin
  if v_eu.perfil <> 'admin' then raise exception 'Apenas administradores cadastram usuários.'; end if;
  select * into v_atual from public.usuarios u where u.id = p_id for update;
  v_novo := not found;
  if not v_novo and p_id <> v_eu.id and not public.posso_administrar_usuario(p_id) then
    raise exception 'Você não pode alterar este usuário.';
  end if;
  if p_id = v_eu.id and (p_perfil, p_admin_geral, p_ativo, p_empresa) is distinct from (v_eu.perfil, v_eu.admin_geral, v_eu.ativo, v_eu.empresa_id) then
    raise exception 'Você não pode mudar o próprio nível de acesso.';
  end if;
  if not v_eu.admin_geral and (p_admin_geral or p_empresa is distinct from v_eu.empresa_id) then
    raise exception 'Você só pode cadastrar usuários da sua empresa.';
  end if;
  if p_perfil = 'gestor' and coalesce(cardinality(p_obras_geridas), 0) = 0 then
    raise exception 'Escolha ao menos uma obra para o gestor.';
  end if;
  if exists (select 1 from unnest(p_obras_geridas) x where x not in (select o.id from public.obras o where o.empresa_id = p_empresa)) then
    raise exception 'A obra não pertence à empresa escolhida.';
  end if;
  if v_novo then
    insert into public.usuarios (id, usuario, nome, matricula, funcao, perfil, admin_geral, empresa_id, obra_id, ativo)
    values (p_id, p_usuario, btrim(p_nome), nullif(btrim(p_matricula), ''), nullif(btrim(p_funcao), ''), p_perfil, p_admin_geral, p_empresa, p_obra, p_ativo);
  else
    update public.usuarios set nome = btrim(p_nome), matricula = nullif(btrim(p_matricula), ''), funcao = nullif(btrim(p_funcao), ''),
      perfil = p_perfil, admin_geral = p_admin_geral, empresa_id = p_empresa, obra_id = p_obra, ativo = p_ativo where id = p_id;
  end if;
  delete from public.gestor_obras g where g.usuario_id = p_id and (p_perfil <> 'gestor' or g.obra_id <> all (p_obras_geridas));
  if p_perfil = 'gestor' then
    insert into public.gestor_obras (usuario_id, obra_id) select p_id, x from unnest(p_obras_geridas) x on conflict do nothing;
  end if;
  if not p_ativo then delete from public.push_inscricoes where usuario_id = p_id; end if;
end $$;

create function public.senha_provisoria_definida(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.posso_administrar_usuario(p_id) then raise exception 'Você não pode alterar este usuário.'; end if;
  update public.usuarios set deve_trocar_senha = true where id = p_id;
end $$;

create function public.concluir_troca_senha() returns void
language sql security definer set search_path = '' as $$
  update public.usuarios set deve_trocar_senha = false where id = auth.uid() and ativo
$$;

create function public.aceitar_termo(p_versao text) returns void
language sql security definer set search_path = '' as $$
  update public.usuarios set termo_versao = left(p_versao, 20), termo_aceito_em = now() where id = auth.uid() and ativo
$$;

-- Primeira instalação: só funciona com a chave de servidor e enquanto não existir nenhum usuário.
create function public.instalado() returns boolean
language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.usuarios) $$;

create function public.instalar(p_id uuid, p_usuario text, p_nome text, p_empresa text, p_obra text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_empresa uuid; v_obra uuid;
begin
  perform pg_advisory_xact_lock(741852);
  if public.instalado() then raise exception 'O aplicativo já foi instalado.'; end if;
  insert into public.empresas (nome) values (btrim(p_empresa)) returning id into v_empresa;
  insert into public.obras (empresa_id, nome) values (v_empresa, btrim(p_obra)) returning id into v_obra;
  insert into public.usuarios (id, usuario, nome, funcao, perfil, admin_geral, empresa_id, obra_id, deve_trocar_senha)
  values (p_id, p_usuario, btrim(p_nome), 'Segurança do Trabalho', 'admin', true, v_empresa, v_obra, false);
end $$;

-- Notificações ----------------------------------------------------------------
create function public.marcar_lidas(p_id bigint default null) returns void
language sql security definer set search_path = '' as $$
  update public.notificacoes set lida_em = now()
  where usuario_id = privado.meu_id() and lida_em is null and (p_id is null or id = p_id)
$$;

create function public.salvar_push(p_endpoint text, p_p256dh text, p_auth text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_eu public.usuarios := privado.eu();
begin
  insert into public.push_inscricoes (endpoint, usuario_id, p256dh, auth) values (p_endpoint, v_eu.id, p_p256dh, p_auth)
  on conflict (endpoint) do update set usuario_id = excluded.usuario_id, p256dh = excluded.p256dh, auth = excluded.auth;
end $$;

create function public.remover_push(p_endpoint text) returns void
language sql security definer set search_path = '' as $$
  delete from public.push_inscricoes where endpoint = p_endpoint and usuario_id = auth.uid()
$$;

create function public.processar_prazos() returns void
language plpgsql security definer set search_path = '' as $$
declare r record; v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  for r in
    select a.*, o.nome obra, e.dias_alerta_prazo dias
    from public.atos_inseguros a join public.obras o on o.id = a.obra_id join public.empresas e on e.id = a.empresa_id
    where a.status in ('acao_definida','em_andamento') and a.prazo <= v_hoje + e.dias_alerta_prazo
  loop
    if r.prazo < v_hoje then
      perform privado.notificar(privado.gestores_da_obra(r.obra_id) || r.responsavel_id, 'acao_atrasada', 'Ação corretiva atrasada',
        r.numero || ' em ' || r.obra || '. Venceu em ' || to_char(r.prazo, 'DD/MM/YYYY') || '.', '/atos/' || r.id, 'atraso:' || r.id || ':' || r.prazo);
    else
      perform privado.notificar(array[r.responsavel_id], 'prazo_proximo', 'Prazo de correção próximo',
        r.numero || ' em ' || r.obra || '. Vence em ' || to_char(r.prazo, 'DD/MM/YYYY') || '.', '/atos/' || r.id, 'prazo:' || r.id || ':' || r.prazo);
    end if;
  end loop;
end $$;

-- Entrega ao servidor as notificações que ainda não foram enviadas ao celular.
create function public.reservar_push() returns table (endpoint text, p256dh text, auth text, titulo text, corpo text, link text)
language sql volatile security definer set search_path = '' as $$
  with reservadas as (
    update public.notificacoes n set push_em = now()
    where n.id in (select x.id from public.notificacoes x where x.push_em is null order by x.id limit 200 for update skip locked)
    returning n.*)
  select p.endpoint, p.p256dh, p.auth, r.titulo, r.corpo, r.link
  from reservadas r join public.push_inscricoes p on p.usuario_id = r.usuario_id
  where r.criado_em > now() - interval '1 day'
$$;

-- Permissão de execução: nada é público; cada função é liberada para quem precisa.
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema privado from public, anon, authenticated;
grant execute on function privado.obras_geridas, privado.obras_registro, privado.empresas_visiveis, privado.empresas_administradas,
  privado.eu_admin_geral, privado.meu_id, privado.sou_autor, privado.obra_do_ato to authenticated;
grant execute on function public.outras_empresas, public.pessoas_da_obra, public.responsaveis_da_obra, public.obras_para_registro, public.criar_ato_inseguro,
  public.criar_reconhecimento, public.validar_reconhecimento, public.tratar_ato, public.atualizar_andamento, public.pode_enviar_evidencia,
  public.salvar_empresa, public.salvar_obra, public.posso_administrar_usuario, public.salvar_usuario, public.senha_provisoria_definida,
  public.concluir_troca_senha, public.aceitar_termo, public.marcar_lidas, public.salvar_push, public.remover_push to authenticated;
grant execute on function public.vincular_foto, public.instalado, public.instalar, public.processar_prazos, public.reservar_push to service_role;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- Verificação diária de prazos às 7h (horário de Brasília), se a extensão estiver disponível.
do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('atitude-prazos', '0 10 * * *', 'select public.processar_prazos()');
exception when others then
  raise notice 'pg_cron indisponível: agende public.processar_prazos() uma vez por dia (veja docs/PUBLICACAO.md).';
end $$;
