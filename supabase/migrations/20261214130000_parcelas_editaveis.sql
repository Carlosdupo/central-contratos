-- Parcelas editáveis na abertura (pedido do setor de Projetos, 14/12/2026): o setor dá nome livre às parcelas
-- (ex.: as 8 parcelas do arquitetônico) e marca quais são do projeto legal. Cada etapa de p_etapas pode trazer
-- "pl": true/false; sem a marca vale a regra antiga (nome começando com "PL"). Disciplina sem projeto legal
-- não recebe as parcelas do PL, e o % delas vai para o PR (ou para a última parcela).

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
      coalesce((select sum(t.percentual) from jsonb_to_recordset(p_etapas) as t(etapa text, percentual numeric, pl boolean) where coalesce(t.pl, t.etapa ilike 'PL%')), 0) end;
    v_k := 0;
    for e in select t.etapa, t.percentual, t.n from rows from (jsonb_to_recordset(p_etapas) as (etapa text, percentual numeric, pl boolean)) with ordinality as t(etapa, percentual, pl, n)
             where coalesce(d.tem_pl, false) or not coalesce(t.pl, t.etapa ilike 'PL%') order by t.n loop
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
