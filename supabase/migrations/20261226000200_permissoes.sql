-- ATITUDE SEGURA · Quem pode ver o quê (RLS)

-- Obras que o usuário atual administra ou gerencia.
create function privado.obras_geridas() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select o.id
  from public.obras o
  join public.usuarios u on u.id = auth.uid() and u.ativo
  where (u.perfil = 'admin' and (u.admin_geral or o.empresa_id = u.empresa_id))
     or (u.perfil = 'gestor' and exists (
          select 1 from public.gestor_obras g where g.usuario_id = u.id and g.obra_id = o.id))
$$;

-- Obras (ativas) nas quais o usuário atual pode fazer registros.
create function privado.obras_registro() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select o.id
  from public.obras o
  join public.empresas e on e.id = o.empresa_id and e.ativo
  where o.ativo
    and (o.id in (select privado.obras_geridas())
      or o.id = (select u.obra_id from public.usuarios u where u.id = auth.uid() and u.ativo))
$$;

create function privado.empresas_visiveis() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select e.id from public.empresas e
  join public.usuarios u on u.id = auth.uid() and u.ativo
  where u.admin_geral or e.id = u.empresa_id
$$;

create function privado.empresas_administradas() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select e.id from public.empresas e
  join public.usuarios u on u.id = auth.uid() and u.ativo and u.perfil = 'admin'
  where u.admin_geral or e.id = u.empresa_id
$$;

create function privado.eu_admin_geral() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.usuarios u where u.id = auth.uid() and u.ativo and u.admin_geral)
$$;

create function privado.meu_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select u.id from public.usuarios u where u.id = auth.uid() and u.ativo
$$;

create function privado.sou_autor(p_ato uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.atos_identificacao i where i.ato_id = p_ato and i.autor_id = privado.meu_id())
$$;

create function privado.obra_do_ato(p_ato uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select a.obra_id from public.atos_inseguros a where a.id = p_ato
$$;

-- Ponto de partida: ninguém acessa nada. Depois libera-se só leitura.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all tables in schema privado from anon, authenticated, public;
grant select on public.empresas, public.obras, public.usuarios, public.gestor_obras, public.atos_inseguros,
  public.atos_identificacao, public.reconhecimentos, public.fotos, public.historico, public.notificacoes,
  public.auditoria, public.analises_ia to authenticated;
grant all on all tables in schema public to service_role;

do $$
declare t text;
begin
  foreach t in array array['empresas','obras','usuarios','gestor_obras','atos_inseguros','atos_identificacao',
    'reconhecimentos','fotos','historico','notificacoes','push_inscricoes','auditoria','analises_ia'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;
alter table privado.contadores enable row level security;

create policy ver on public.empresas for select to authenticated
  using (id in (select privado.empresas_visiveis()));

-- O colaborador vê os nomes das obras da própria empresa (necessário para os Destaques).
create policy ver on public.obras for select to authenticated
  using (empresa_id in (select privado.empresas_visiveis()));

create policy ver on public.usuarios for select to authenticated
  using (id = (select auth.uid())
    or obra_id in (select privado.obras_geridas())
    or empresa_id in (select privado.empresas_administradas())
    or (select privado.eu_admin_geral()));

create policy ver on public.gestor_obras for select to authenticated
  using (usuario_id = (select privado.meu_id()) or obra_id in (select privado.obras_geridas()));

create policy ver on public.atos_inseguros for select to authenticated
  using (obra_id in (select privado.obras_geridas())
    or responsavel_id = (select privado.meu_id())
    or privado.sou_autor(id));

-- O responsável pela correção NÃO vê autor nem envolvido.
create policy ver on public.atos_identificacao for select to authenticated
  using (autor_id = (select privado.meu_id())
    or privado.obra_do_ato(ato_id) in (select privado.obras_geridas()));

create policy ver on public.reconhecimentos for select to authenticated
  using (obra_id in (select privado.obras_geridas())
    or autor_id = (select privado.meu_id())
    or (status = 'validado' and empresa_id in (select privado.empresas_visiveis())));

create policy ver on public.fotos for select to authenticated
  using (
    (ato_id is not null and exists (select 1 from public.atos_inseguros a where a.id = ato_id))
    or (reconhecimento_id is not null and exists (
      select 1 from public.reconhecimentos r where r.id = reconhecimento_id
        and (r.obra_id in (select privado.obras_geridas())
          or r.autor_id = (select privado.meu_id())
          or (r.status = 'validado' and (r.foto_publica or r.reconhecido_id = (select privado.meu_id())))))));

create policy ver on public.historico for select to authenticated
  using ((ato_id is not null and exists (select 1 from public.atos_inseguros a where a.id = ato_id))
    or (reconhecimento_id is not null and exists (
      select 1 from public.reconhecimentos r where r.id = reconhecimento_id
        and (r.obra_id in (select privado.obras_geridas()) or r.autor_id = (select privado.meu_id())))));

create policy ver on public.notificacoes for select to authenticated
  using (usuario_id = (select privado.meu_id()));

create policy ver on public.auditoria for select to authenticated
  using (empresa_id in (select privado.empresas_administradas()) or (select privado.eu_admin_geral()));

create policy ver on public.analises_ia for select to authenticated
  using (privado.obra_do_ato(ato_id) in (select privado.obras_geridas()));

-- Histórico e auditoria não podem ser alterados nem apagados, nem pela chave de servidor.
create function privado.bloquear_alteracao() returns trigger language plpgsql set search_path = '' as $$
begin
  raise exception 'Este histórico não pode ser alterado nem apagado.';
end $$;
create trigger imutavel before update or delete on public.historico for each row execute function privado.bloquear_alteracao();
create trigger imutavel before update or delete on public.auditoria for each row execute function privado.bloquear_alteracao();
create trigger sem_exclusao before delete on public.atos_inseguros for each row execute function privado.bloquear_alteracao();
create trigger sem_exclusao before delete on public.reconhecimentos for each row execute function privado.bloquear_alteracao();

-- Garantia final do anonimato: mesmo um erro futuro no código não consegue gravar o autor.
create function privado.garantir_anonimato() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (new.autor_id is not null or new.autor_nome is not null)
     and (select a.anonimo from public.atos_inseguros a where a.id = new.ato_id) then
    raise exception 'Registro anônimo não pode ter autor.';
  end if;
  return new;
end $$;
create trigger garantir_anonimato before insert or update on public.atos_identificacao
  for each row execute function privado.garantir_anonimato();

create function privado.anonimo_definitivo() returns trigger language plpgsql set search_path = '' as $$
begin
  raise exception 'A condição de anonimato não pode ser alterada.';
end $$;
create trigger anonimo_definitivo before update of anonimo on public.atos_inseguros
  for each row when (old.anonimo is distinct from new.anonimo) execute function privado.anonimo_definitivo();

-- Auditoria dos cadastros e permissões.
create function privado.auditar() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_antes jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  v_depois jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  v jsonb := coalesce(v_depois, v_antes);
  v_empresa uuid;
begin
  if v_antes is not distinct from v_depois then return null; end if;
  v_empresa := case tg_table_name
    when 'empresas' then (v ->> 'id')::uuid
    when 'gestor_obras' then (select o.empresa_id from public.obras o where o.id = (v ->> 'obra_id')::uuid)
    else (v ->> 'empresa_id')::uuid end;
  insert into public.auditoria (tabela, registro_id, empresa_id, ator_id, ator_nome, operacao, antes, depois)
  values (tg_table_name, coalesce(v ->> 'id', v ->> 'usuario_id'), v_empresa, auth.uid(),
    (select u.nome from public.usuarios u where u.id = auth.uid()), tg_op, v_antes, v_depois);
  return null;
end $$;
create trigger auditar after insert or update or delete on public.empresas for each row execute function privado.auditar();
create trigger auditar after insert or update or delete on public.obras for each row execute function privado.auditar();
create trigger auditar after insert or update or delete on public.usuarios for each row execute function privado.auditar();
create trigger auditar after insert or update or delete on public.gestor_obras for each row execute function privado.auditar();

-- Fotos: armazenamento privado. Só o servidor envia; a leitura segue a regra da tabela "fotos".
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 3145728, array['image/jpeg']) on conflict (id) do nothing;
create policy "atitude: ver fotos permitidas" on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and exists (select 1 from public.fotos f where f.caminho = name));
