-- Trilha de Projetos (fluxo 4) passa a ser do perfil Projetos (Eduarda), não do perfil Contratos (Pamela).
-- E, até a Clicksign, a aprovação da direção não é exigida: na abertura ela fica "pulada" e o contrato no Sienge começa.
-- Decisões de 10/12/2026 (ver docs/adr/0007-trilha-projetos.md).

-- Etapas do fluxo 4: o responsável é o perfil Projetos.
update public.etapas_fluxo set papel = 'projetos' where versao = 4 and papel = 'contratos';

-- O perfil Projetos vê as obras como Contratos e Direção (mesma regra de antes, com 'projetos' na lista).
create or replace function app.pode_ver_obra(p_obra uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.usuarios u
    join public.usuario_papeis up on up.usuario_id = u.id
    where u.id = (select auth.uid()) and u.ativo and u.tipo = 'interno'
      and (
        up.papel in ('suprimentos', 'gerente_suprimentos', 'contratos', 'direcao', 'rh', 'sst', 'projetos')
        or (up.papel = 'admin' and app.aal2())
        or (up.papel = 'coordenador_obra' and exists (
              select 1 from public.usuario_obras uo where uo.usuario_id = u.id and uo.obra_id = p_obra))
      )
  )
$$;

-- Funções da trilha: o mesmo texto de 20261209120000_trilha_projetos.sql, com o perfil Projetos no lugar de Contratos.
create or replace function app.exigir_projeto(p_contratacao uuid) returns public.contratacoes
language plpgsql security definer set search_path = '' as $$
declare
  v_c public.contratacoes;
begin
  if not app.tem_papel('projetos') then
    raise exception 'Só o setor de Projetos (perfil Projetos) altera contratos de projeto.' using errcode = '42501';
  end if;
  select * into v_c from public.contratacoes where id = p_contratacao and fluxo_versao = 4 for update;
  if not found then raise exception 'Contrato de projeto não encontrado.' using errcode = 'P0001'; end if;
  if v_c.situacao = 'cancelada' then raise exception 'Contratação cancelada.' using errcode = 'P0001'; end if;
  return v_c;
end $$;

create or replace function public.abrir_contratacao_projeto(
  p_obra uuid, p_servico text, p_fornecedor text, p_cnpj text, p_origem text, p_area numeric, p_aceite text,
  p_etapas jsonb, p_disciplinas jsonb
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_ano text := to_char(now() at time zone 'America/Sao_Paulo', 'YYYY');
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_limite numeric := coalesce((select (valor #>> '{}')::numeric from public.parametros where chave = 'limite_escolha_obra_reais'), 4000);
  v_prazos jsonb := coalesce((select valor from public.parametros where chave = 'prazos_etapas'), '{}');
  v_cnpj text := nullif(regexp_replace(coalesce(p_cnpj, ''), '\D', '', 'g'), '');
  v_soma numeric;
  v_qtd int;
  v_total numeric := 0;
  v_disc uuid;
  v_valor numeric;
  v_ordem int := 0;
  v_pl numeric;
  d record;
  e record;
  v_k int;
begin
  if not app.tem_papel('projetos') then
    raise exception 'Só o setor de Projetos (perfil Projetos) abre contratação de projeto.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.obras where id = p_obra and ativa) then raise exception 'Obra inválida.' using errcode = 'P0001'; end if;
  if length(btrim(coalesce(p_servico, ''))) not between 3 and 200 then raise exception 'Descreva o objeto do contrato.' using errcode = 'P0001'; end if;
  if length(btrim(coalesce(p_fornecedor, ''))) not between 2 and 160 then raise exception 'Informe o fornecedor.' using errcode = 'P0001'; end if;
  if v_cnpj is not null and length(v_cnpj) <> 14 then raise exception 'CNPJ inválido.' using errcode = 'P0001'; end if;
  if p_origem not in ('tres_orcamentos', 'orcamento_unico') then raise exception 'Informe a origem: 3 orçamentos ou orçamento único.' using errcode = 'P0001'; end if;
  if p_aceite not in ('marco', 'parcela') then raise exception 'Informe como é o aceite da proposta.' using errcode = 'P0001'; end if;
  if p_area is not null and (p_area <= 0 or p_area > 10000000) then raise exception 'Área inválida.' using errcode = 'P0001'; end if;

  -- Etapas de pagamento
  if jsonb_typeof(p_etapas) <> 'array' or jsonb_array_length(p_etapas) not between 1 and 12 then
    raise exception 'Informe as etapas de pagamento (até 12).' using errcode = 'P0001';
  end if;
  begin
    select sum(percentual), count(*), count(distinct lower(btrim(etapa))) filter (where length(btrim(etapa)) between 1 and 40 and percentual >= 0)
    into v_soma, v_qtd, v_k from jsonb_to_recordset(p_etapas) as t(etapa text, percentual numeric);
  exception when others then
    raise exception 'Etapas de pagamento inválidas.' using errcode = 'P0001';
  end;
  if v_k <> v_qtd then raise exception 'Confira as etapas de pagamento: nome, %% e sem repetir.' using errcode = 'P0001'; end if;
  if round(v_soma, 3) <> 100 then raise exception '%', 'Os % das etapas somam ' || replace(trim_scale(round(v_soma, 3))::text, '.', ',') || '; precisam somar 100.' using errcode = 'P0001'; end if;
  if (p_aceite = 'parcela') <> exists (select 1 from jsonb_to_recordset(p_etapas) as t(etapa text, percentual numeric) where t.etapa = 'Aceite' and t.percentual > 0) then
    raise exception 'Aceite como parcela paga precisa da etapa "Aceite" com %%; aceite como marco não tem parcela.' using errcode = 'P0001';
  end if;

  -- Disciplinas
  if jsonb_typeof(p_disciplinas) <> 'array' or jsonb_array_length(p_disciplinas) not between 1 and 40 then
    raise exception 'Escolha de 1 a 40 disciplinas.' using errcode = 'P0001';
  end if;

  insert into public.contratacoes (codigo, obra_id, servico, pacote, valor_orcado, tipo, negociacao, fornecedor_nome, fornecedor_cnpj,
    prazos, limite_obra, fluxo_versao, negociacao_a_partir_de)
  values (
    'CT-' || v_ano || '-' || lpad(nextval('public.contratacoes_numero')::text, 3, '0'),
    p_obra, btrim(p_servico), 'Projetos: ' || jsonb_array_length(p_disciplinas) || case when jsonb_array_length(p_disciplinas) = 1 then ' disciplina' else ' disciplinas' end,
    null, 'contrato', 'suprimentos', btrim(p_fornecedor), v_cnpj,
    jsonb_set(v_prazos, '{5}', '{"dias": 2, "uteis": true}'::jsonb), v_limite, 4, v_hoje
  ) returning id into v_id;

  for d in select * from jsonb_to_recordset(p_disciplinas) as t(projeto smallint, nome text, preco_m2 numeric, valor numeric, tem_pl boolean) loop
    v_ordem := v_ordem + 1;
    if length(btrim(coalesce(d.nome, ''))) not between 2 and 80 then raise exception 'Nome de disciplina inválido.' using errcode = 'P0001'; end if;
    if d.projeto is not null and not exists (select 1 from public.projetos_padrao where numero = d.projeto) then
      raise exception 'Projeto da lista-padrão inexistente.' using errcode = 'P0001';
    end if;
    if p_area is not null then
      if d.preco_m2 is null or d.preco_m2 <= 0 or d.preco_m2 > 100000 then
        raise exception '%', 'Informe o R$/m² de ' || btrim(d.nome) || '.' using errcode = 'P0001';
      end if;
      v_valor := round(p_area * d.preco_m2, 2);
    else
      if d.valor is null or d.valor <= 0 or d.valor > 1e11 then raise exception '%', 'Informe o valor de ' || btrim(d.nome) || '.' using errcode = 'P0001'; end if;
      v_valor := round(d.valor, 2);
    end if;
    insert into public.projeto_disciplinas (contratacao_id, projeto_numero, nome, preco_m2, tem_pl, ordem)
    values (v_id, d.projeto, btrim(d.nome), case when p_area is not null then d.preco_m2 end, coalesce(d.tem_pl, false), v_ordem)
    returning id into v_disc;
    -- Sem projeto legal: os % do PL vão para o PR (ou para a última etapa, se não houver PR).
    v_pl := case when coalesce(d.tem_pl, false) then 0 else
      coalesce((select sum(t.percentual) from jsonb_to_recordset(p_etapas) as t(etapa text, percentual numeric) where t.etapa ilike 'PL%'), 0) end;
    v_k := 0;
    for e in select t.etapa, t.percentual, t.n from rows from (jsonb_to_recordset(p_etapas) as (etapa text, percentual numeric)) with ordinality as t(etapa, percentual, n)
             where coalesce(d.tem_pl, false) or t.etapa not ilike 'PL%' order by t.n loop
      v_k := v_k + 1;
      insert into public.projeto_parcelas (disciplina_id, contratacao_id, etapa, percentual, valor, ordem)
      values (v_disc, v_id, btrim(e.etapa), e.percentual, 0, v_k);
    end loop;
    if v_pl > 0 then
      update public.projeto_parcelas set percentual = percentual + v_pl
      where id = coalesce(
        (select id from public.projeto_parcelas where disciplina_id = v_disc and etapa = 'PR'),
        (select id from public.projeto_parcelas where disciplina_id = v_disc order by ordem desc limit 1));
    end if;
    perform app.projeto_redistribuir(v_disc, v_valor);
    v_total := v_total + v_valor;
  end loop;

  update public.contratacoes set valor_orcado = v_total, valor_negociado = v_total where id = v_id;
  insert into public.contratos_projeto (contratacao_id, area_m2, origem, aceite, data_base, valor_original)
  values (v_id, p_area, p_origem, p_aceite, v_hoje, v_total);

  insert into public.contratacao_etapas (contratacao_id, etapa) select v_id, etapa from public.etapas_fluxo where versao = 4;
  update public.contratacao_etapas set situacao = 'concluida', iniciada_em = now(), concluida_em = now(), concluida_por = auth.uid()
  where contratacao_id = v_id and etapa = app.etapa_da_chave(v_id, 'solicitacao');
  -- Até a Clicksign: a aprovação da direção não é exigida (fica "pulada"); com a Clicksign, a assinatura da direção faz esse papel.
  update public.contratacao_etapas set situacao = 'pulada', concluida_em = now()
  where contratacao_id = v_id and etapa = app.etapa_da_chave(v_id, 'aprovacao_direcao');
  perform app.liberar_etapas(v_id);
  return v_id;
end $$;

create or replace function public.marcar_projeto_obra(
  p_obra uuid, p_numero smallint, p_situacao text,
  p_fornecedor text default null, p_valor numeric default null, p_data date default null, p_pago boolean default false, p_observacao text default null
) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not app.tem_papel('projetos') then raise exception 'Só o setor de Projetos (perfil Projetos) altera a lista de projetos.' using errcode = '42501'; end if;
  if not exists (select 1 from public.obras where id = p_obra) then raise exception 'Obra inválida.' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.projetos_padrao where numero = p_numero) then raise exception 'Projeto inexistente.' using errcode = 'P0001'; end if;
  if p_situacao = 'falta' then
    delete from public.projeto_obra_itens where obra_id = p_obra and projeto_numero = p_numero;
    return;
  end if;
  if p_situacao not in ('nao_se_aplica', 'sem_contrato') then raise exception 'Situação inválida.' using errcode = 'P0001'; end if;
  if p_situacao = 'sem_contrato' then
    if length(btrim(coalesce(p_fornecedor, ''))) < 2 then raise exception 'Informe o fornecedor.' using errcode = 'P0001'; end if;
    if p_valor is null or p_valor <= 0 then raise exception 'Informe o valor.' using errcode = 'P0001'; end if;
    if p_data is null or p_data > (now() at time zone 'America/Sao_Paulo')::date then raise exception 'Informe a data do fechamento.' using errcode = 'P0001'; end if;
  end if;
  insert into public.projeto_obra_itens (obra_id, projeto_numero, situacao, fornecedor, valor, data, pago, observacao, atualizado_por, atualizado_em)
  values (p_obra, p_numero, p_situacao,
    case when p_situacao = 'sem_contrato' then left(btrim(p_fornecedor), 160) end,
    case when p_situacao = 'sem_contrato' then round(p_valor, 2) end,
    case when p_situacao = 'sem_contrato' then p_data end,
    p_situacao = 'sem_contrato' and coalesce(p_pago, false),
    nullif(left(btrim(coalesce(p_observacao, '')), 300), ''), auth.uid(), now())
  on conflict (obra_id, projeto_numero) do update set
    situacao = excluded.situacao, fornecedor = excluded.fornecedor, valor = excluded.valor, data = excluded.data,
    pago = excluded.pago, observacao = excluded.observacao, atualizado_por = excluded.atualizado_por, atualizado_em = excluded.atualizado_em;
end $$;

create or replace function app.avisar_mudanca_etapa() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_c public.contratacoes;
  v_nome text;
  v_chave text;
begin
  select * into v_c from public.contratacoes where id = new.contratacao_id;
  select nome, chave into v_nome, v_chave from public.etapas_fluxo where versao = v_c.fluxo_versao and etapa = new.etapa;
  if new.situacao = 'em_andamento' and coalesce(current_setting('app.devolucao', true), '') <> '1' then
    perform app.avisar(
      array(select app.destinatarios_da_etapa(v_c.obra_id, new.etapa, v_c.fluxo_versao)),
      'etapa', v_c.codigo || ': chegou a etapa ' || new.etapa || ' (' || v_nome || ') para a sua área', null, v_c.id,
      'etapa:' || v_c.id || ':' || new.etapa || ':' || extract(epoch from coalesce(new.iniciada_em, now()))::bigint);
  elsif new.situacao = 'concluida' and v_chave = 'autorizacao' then
    perform app.avisar(
      array(select u.id from public.usuario_obras uo join public.usuarios u on u.id = uo.usuario_id and u.ativo and u.tipo = 'interno' where uo.obra_id = v_c.obra_id),
      'autorizada', v_c.codigo || ': contratação autorizada pelo gerente de suprimentos', null, v_c.id, 'autorizada:' || v_c.id);
  elsif new.situacao in ('concluida', 'pulada') and v_chave = 'liberacao' and v_c.fluxo_versao = 4 then
    perform app.avisar(
      array(select u.id from public.usuario_papeis up join public.usuarios u on u.id = up.usuario_id and u.ativo and u.tipo = 'interno' where up.papel = 'projetos'),
      'liberada', v_c.codigo || ': contrato de projeto ativo', null, v_c.id, 'liberada:' || v_c.id);
  elsif new.situacao in ('concluida', 'pulada') and v_chave = 'liberacao' then
    perform app.avisar(
      array(select u.id from public.usuario_obras uo join public.usuarios u on u.id = uo.usuario_id and u.ativo and u.tipo = 'interno' where uo.obra_id = v_c.obra_id),
      'liberada', v_c.codigo || ': empresa liberada para a obra', null, v_c.id, 'liberada:' || v_c.id);
  end if;
  return null;
end $$;

create or replace function public.cancelar_contratacao(p_contratacao uuid, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_obra uuid := (select obra_id from public.contratacoes where id = p_contratacao);
  v_projeto boolean := exists (select 1 from public.contratacoes where id = p_contratacao and fluxo_versao = 4);
begin
  if not (app.admin_verificado()
          or (v_obra is not null and not v_projeto and app.pode_agir_como('coordenador_obra', v_obra))
          or (v_projeto and app.tem_papel('projetos'))) then
    raise exception 'Só o administrador ou o coordenador da obra cancela contratação.' using errcode = '42501';
  end if;
  if length(btrim(coalesce(p_motivo, ''))) < 5 then raise exception 'Escreva o motivo do cancelamento.' using errcode = 'P0001'; end if;
  update public.contratacoes set situacao = 'cancelada', cancelamento_motivo = btrim(p_motivo)
  where id = p_contratacao and situacao = 'em_andamento';
  if not found then raise exception 'Contratação não encontrada ou já encerrada.' using errcode = 'P0001'; end if;
end $$;

-- Contratações de projeto já abertas esperando a direção: a aprovação também fica pulada.
do $$
declare r record;
begin
  for r in
    select ce.contratacao_id from public.contratacao_etapas ce
    join public.contratacoes c on c.id = ce.contratacao_id and c.fluxo_versao = 4 and c.situacao = 'em_andamento'
    join public.etapas_fluxo f on f.versao = 4 and f.etapa = ce.etapa and f.chave = 'aprovacao_direcao'
    where ce.situacao in ('pendente', 'em_andamento')
  loop
    update public.contratacao_etapas set situacao = 'pulada', concluida_em = now()
    where contratacao_id = r.contratacao_id and etapa = app.etapa_da_chave(r.contratacao_id, 'aprovacao_direcao');
    perform app.liberar_etapas(r.contratacao_id);
  end loop;
end $$;
