-- Trilha de Projetos (fluxo 4). Pedido do setor de Projetos em 08/12/2026; decisões em docs/adr/0007-trilha-projetos.md.
-- O perfil Contratos (setor de Projetos) abre a contratação de projeto e segue uma trilha própria, mais curta que a da obra:
--   1 solicitacao (a abertura conclui) · 5 aprovacao_direcao (Direção) · 7 contrato (Sienge e minuta) ·
--   9 assinaturas_projeto (registradas por Contratos; sem Clicksign por enquanto) · 12 liberacao (contrato ativo)
-- Além da trilha: área e preço por m², disciplinas, parcelas por etapa de pagamento, aditivos (área, reajuste INCC, escopo)
-- e a lista-padrão de projetos de cada obra (o que falta contratar). Só acrescenta; nada é apagado.
--
-- Regras de valor (iguais a lib/projetos.ts, que faz a prévia na tela):
--   valor da disciplina = área × R$/m² (ou valor fechado); parcela = valor × % (centavos; a última fica com a sobra).
--   Disciplina sem projeto legal: os % do PL passam para o PR.
--   Mudança de área: cada disciplina muda (área nova − área atual) × R$/m²; a parcela entregue ou paga fica pelo valor antigo
--   e a diferença se divide entre as parcelas em aberto, pelos %. A diferença total vira aditivo, com motivo.
--   Reajuste INCC: só as parcelas em aberto; o R$/m² também é reajustado (vale para as próximas mudanças de área).

-- Lista-padrão de projetos (Lista Mestra do ConstruManager, obra Block, pasta 03. Projetos) ---------------------------
create table public.projetos_padrao (
  numero smallint primary key check (numero between 1 and 99),
  nome text not null check (length(btrim(nome)) between 2 and 80),
  fases text not null default '',
  tem_pl boolean not null default false
);
insert into public.projetos_padrao (numero, nome, fases, tem_pl) values
  (1, 'Arquitetônico', 'EP · AP · PL · PR · EX', true),
  (2, 'Planialtimétrico', 'EX', false),
  (3, 'Sondagem', '', false),
  (4, 'Fundações e Contenções', 'EP · AP · PR · EX', false),
  (5, 'Estrutura', 'EP · AP · PR · EX', false),
  (6, 'Prevenção e Combate a Incêndio', 'EP · AP · PL · PR · EX', true),
  (7, 'Sprinkler', 'EP · AP · PL · PR · EX', true),
  (8, 'Plano de Emergência', 'PL · EX', true),
  (9, 'Iluminação de Emergência', 'EP · AP · PR · EX', false),
  (10, 'Pressurização de Escadas', 'EP · AP · PR · EX', false),
  (11, 'Sistema de Gás', 'EP · AP · PL · PR · EX', true),
  (12, 'Hidráulica', 'EP · AP · PL · PR · EX', true),
  (13, 'Sanitário', 'EP · AP · PL · PR · EX', true),
  (14, 'Piscina', 'EP · AP · PR · EX', false),
  (15, 'Elétrico', 'EP · AP · PL · PR · EX', true),
  (16, 'Telecom', 'EP · AP · PR · EX', false),
  (17, 'Automação', 'EP · AP · PR · EX', false),
  (18, 'SPDA', 'EP · AP · PR · EX', false),
  (19, 'HVAC', 'EP · AP · PL · PR · EX', true),
  (20, 'Elevadores', 'Cálculo de tráfego · EX', false),
  (21, 'Fachada', 'EP · AP · PR · EX', false),
  (22, 'Vedação', 'EP · AP · PR · EX', false),
  (23, 'Churrasqueiras', 'EP · AP · PR · EX', false),
  (24, 'Esquadrias', 'EP · AP · PR · EX', false),
  (25, 'Ancoragem', 'EP · AP · PR · EX', false),
  (26, 'Impermeabilização', 'EP · AP · PR · EX', false),
  (27, 'Interiores', 'AP · EX', false),
  (28, 'PGR', '', false),
  (29, 'Segurança', 'Linha de vida · Balancim · Bandejão', false),
  (30, 'Acústica', 'PR · EX', false),
  (31, 'ATP de estrutura', 'Contrato separado', false);

-- Fluxo 4: contratação de projeto ----------------------------------------------------------------------------------
insert into public.etapas_fluxo (versao, etapa, chave, nome, trilha, papel, responsavel, dependencias, itens, pode_pular) values
  (4, 1, 'solicitacao', 'Abertura pelo setor de Projetos', 'negociacao', 'contratos', 'Projetos', '{}', '{}', false),
  (4, 5, 'aprovacao_direcao', 'Aprovação da direção', 'negociacao', 'direcao', 'Direção', '{1}',
    array['Proposta, valor e etapas de pagamento aprovados'], false),
  (4, 7, 'contrato', 'Contrato no Sienge e minuta', 'contrato', 'contratos', 'Projetos', '{5}',
    array['Contrato lançado no Sienge', 'Minuta emitida e enviada ao fornecedor'], false),
  (4, 9, 'assinaturas_projeto', 'Assinaturas do contrato', 'contrato', 'contratos', 'Projetos', '{7}',
    array['Assinado pelo fornecedor', 'Assinado pela direção', 'Assinado pelo setor de Projetos'], false),
  (4, 12, 'liberacao', 'Contrato ativo', 'liberacao', 'contratos', 'Projetos', '{9}',
    array['Parcelas e datas de pagamento conferidas'], false);

-- Contrato de projeto -----------------------------------------------------------------------------------------------
create table public.contratos_projeto (
  id uuid primary key default gen_random_uuid(),
  contratacao_id uuid not null unique references public.contratacoes (id) on delete cascade,
  area_m2 numeric(12, 2) check (area_m2 is null or area_m2 > 0),           -- vazio: contrato de valor fechado
  origem text not null check (origem in ('tres_orcamentos', 'orcamento_unico')),
  aceite text not null check (aceite in ('marco', 'parcela')),              -- aceite de proposta: só marco ou parcela paga
  data_base date not null,                                                  -- aniversário do reajuste INCC
  valor_original numeric(14, 2) not null check (valor_original > 0),
  created_at timestamptz not null default now()
);

create table public.projeto_disciplinas (
  id uuid primary key default gen_random_uuid(),
  contratacao_id uuid not null references public.contratacoes (id) on delete cascade,
  projeto_numero smallint references public.projetos_padrao (numero),
  nome text not null check (length(btrim(nome)) between 2 and 80),
  preco_m2 numeric(12, 4) check (preco_m2 is null or preco_m2 > 0),
  tem_pl boolean not null,
  ordem smallint not null,
  unique (contratacao_id, ordem)
);
create index projeto_disciplinas_contratacao_idx on public.projeto_disciplinas (contratacao_id);

create table public.projeto_parcelas (
  id uuid primary key default gen_random_uuid(),
  disciplina_id uuid not null references public.projeto_disciplinas (id) on delete cascade,
  contratacao_id uuid not null references public.contratacoes (id) on delete cascade,
  etapa text not null check (length(btrim(etapa)) between 1 and 40),
  percentual numeric(6, 3) not null check (percentual between 0 and 100),
  valor numeric(14, 2) not null check (valor >= 0),
  origem text not null default 'base' check (origem in ('base', 'aditivo')),  -- aditivo de escopo não entra na redistribuição
  ordem smallint not null,
  entregue_em date,
  paga_em date,
  check (paga_em is null or entregue_em is not null),
  unique (disciplina_id, ordem)
);
create index projeto_parcelas_contratacao_idx on public.projeto_parcelas (contratacao_id);

create table public.projeto_aditivos (
  id uuid primary key default gen_random_uuid(),
  contratacao_id uuid not null references public.contratacoes (id) on delete cascade,
  numero smallint not null,
  tipo text not null check (tipo in ('area', 'reajuste', 'escopo', 'prazo', 'outro')),
  motivo text not null check (length(btrim(motivo)) between 3 and 120),
  descricao text check (descricao is null or length(descricao) <= 500),
  valor numeric(14, 2) not null,
  area_anterior numeric(12, 2),
  area_nova numeric(12, 2),
  percentual numeric(7, 3),
  criado_por uuid not null references public.usuarios (id) default auth.uid(),
  criado_em timestamptz not null default now(),
  unique (contratacao_id, numero)
);

-- Situação de cada projeto-padrão na obra que não vem de contrato: "não se aplica" ou "fechado sem contrato".
-- Sem linha aqui e sem contrato: falta contratar.
create table public.projeto_obra_itens (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras (id) on delete cascade,
  projeto_numero smallint not null references public.projetos_padrao (numero),
  situacao text not null check (situacao in ('nao_se_aplica', 'sem_contrato')),
  fornecedor text check (fornecedor is null or length(fornecedor) <= 160),
  valor numeric(14, 2) check (valor is null or valor > 0),
  data date,
  pago boolean not null default false,
  observacao text check (observacao is null or length(observacao) <= 300),
  atualizado_por uuid references public.usuarios (id) default auth.uid(),
  atualizado_em timestamptz not null default now(),
  unique (obra_id, projeto_numero),
  check (situacao <> 'sem_contrato' or (fornecedor is not null and valor is not null and data is not null))
);

create trigger auditar_contratos_projeto after insert or update or delete on public.contratos_projeto for each row execute function app.auditar();
create trigger auditar_projeto_disciplinas after insert or update or delete on public.projeto_disciplinas for each row execute function app.auditar();
create trigger auditar_projeto_parcelas after insert or update or delete on public.projeto_parcelas for each row execute function app.auditar();
create trigger auditar_projeto_aditivos after insert or update or delete on public.projeto_aditivos for each row execute function app.auditar();
create trigger auditar_projeto_obra_itens after insert or update or delete on public.projeto_obra_itens for each row execute function app.auditar();

-- RLS: lê quem vê a obra (mesma regra das contratações). Gravação só pelas funções abaixo (sem política de escrita).
alter table public.projetos_padrao enable row level security;
alter table public.contratos_projeto enable row level security;
alter table public.projeto_disciplinas enable row level security;
alter table public.projeto_parcelas enable row level security;
alter table public.projeto_aditivos enable row level security;
alter table public.projeto_obra_itens enable row level security;

create policy projetos_padrao_ler on public.projetos_padrao for select to authenticated using ((select app.usuario_interno_ativo()));
create policy contratos_projeto_ler on public.contratos_projeto for select to authenticated
  using (exists (select 1 from public.contratacoes c where c.id = contratacao_id and (select app.pode_ver_obra(c.obra_id))));
create policy projeto_disciplinas_ler on public.projeto_disciplinas for select to authenticated
  using (exists (select 1 from public.contratacoes c where c.id = contratacao_id and (select app.pode_ver_obra(c.obra_id))));
create policy projeto_parcelas_ler on public.projeto_parcelas for select to authenticated
  using (exists (select 1 from public.contratacoes c where c.id = contratacao_id and (select app.pode_ver_obra(c.obra_id))));
create policy projeto_aditivos_ler on public.projeto_aditivos for select to authenticated
  using (exists (select 1 from public.contratacoes c where c.id = contratacao_id and (select app.pode_ver_obra(c.obra_id))));
create policy projeto_obra_itens_ler on public.projeto_obra_itens for select to authenticated using ((select app.pode_ver_obra(obra_id)));

-- Regras ------------------------------------------------------------------------------------------------------------

-- Divide p_total entre as parcelas em aberto da disciplina (origem base), pelos %; a última fica com a sobra dos centavos.
-- Sem parcela em aberto, cria uma parcela "Ajuste" com o que sobrar. Parcela entregue ou paga não muda.
create function app.projeto_redistribuir(p_disciplina uuid, p_base numeric) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_travado numeric := coalesce((select sum(valor) from public.projeto_parcelas
    where disciplina_id = p_disciplina and origem = 'base' and entregue_em is not null), 0);
  v_resto numeric := round(p_base, 2) - v_travado;
  v_soma numeric;
  v_qtd int;
  v_usado numeric := 0;
  v_i int := 0;
  v_parte numeric;
  r record;
begin
  if v_resto < 0 then
    raise exception '%', 'A mudança deixaria parcelas negativas em ' || (select nome from public.projeto_disciplinas where id = p_disciplina)
      || ': o valor novo é menor que o já entregue ou pago.' using errcode = 'P0001';
  end if;
  select coalesce(sum(percentual), 0), count(*) into v_soma, v_qtd from public.projeto_parcelas
  where disciplina_id = p_disciplina and origem = 'base' and entregue_em is null;
  if v_qtd = 0 then
    if v_resto > 0 then
      insert into public.projeto_parcelas (disciplina_id, contratacao_id, etapa, percentual, valor, ordem)
      select p_disciplina, d.contratacao_id, 'Ajuste', 0, v_resto,
        coalesce((select max(ordem) from public.projeto_parcelas where disciplina_id = p_disciplina), 0) + 1
      from public.projeto_disciplinas d where d.id = p_disciplina;
    end if;
    return;
  end if;
  for r in select id, percentual from public.projeto_parcelas
           where disciplina_id = p_disciplina and origem = 'base' and entregue_em is null order by ordem loop
    v_i := v_i + 1;
    if v_i = v_qtd then
      v_parte := v_resto - v_usado;
    elsif v_soma = 0 then
      v_parte := 0;
    else
      v_parte := round(v_resto * r.percentual / v_soma, 2);
    end if;
    v_usado := v_usado + v_parte;
    update public.projeto_parcelas set valor = v_parte where id = r.id;
  end loop;
end $$;

-- Soma da base (parcelas que vêm do contrato, sem os aditivos de escopo) de uma disciplina.
create function app.projeto_base(p_disciplina uuid) returns numeric
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(valor), 0) from public.projeto_parcelas where disciplina_id = p_disciplina and origem = 'base'
$$;

create function app.projeto_total(p_contratacao uuid) returns numeric
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(valor), 0) from public.projeto_parcelas where contratacao_id = p_contratacao
$$;

-- Contratação de projeto que o setor de Projetos pode alterar (não cancelada).
create function app.exigir_projeto(p_contratacao uuid) returns public.contratacoes
language plpgsql security definer set search_path = '' as $$
declare
  v_c public.contratacoes;
begin
  if not app.tem_papel('contratos') then
    raise exception 'Só o setor de Projetos (perfil Contratos) altera contratos de projeto.' using errcode = '42501';
  end if;
  select * into v_c from public.contratacoes where id = p_contratacao and fluxo_versao = 4 for update;
  if not found then raise exception 'Contrato de projeto não encontrado.' using errcode = 'P0001'; end if;
  if v_c.situacao = 'cancelada' then raise exception 'Contratação cancelada.' using errcode = 'P0001'; end if;
  return v_c;
end $$;

create function app.projeto_registrar_aditivo(
  p_contratacao uuid, p_tipo text, p_motivo text, p_descricao text, p_valor numeric,
  p_area_anterior numeric default null, p_area_nova numeric default null, p_percentual numeric default null
) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if length(btrim(coalesce(p_motivo, ''))) < 3 then raise exception 'Informe o motivo do aditivo.' using errcode = 'P0001'; end if;
  insert into public.projeto_aditivos (contratacao_id, numero, tipo, motivo, descricao, valor, area_anterior, area_nova, percentual)
  values (p_contratacao,
    coalesce((select max(numero) from public.projeto_aditivos where contratacao_id = p_contratacao), 0) + 1,
    p_tipo, left(btrim(p_motivo), 120), nullif(left(btrim(coalesce(p_descricao, '')), 500), ''), p_valor,
    p_area_anterior, p_area_nova, p_percentual);
  update public.contratacoes set valor_negociado = nullif(app.projeto_total(p_contratacao), 0), updated_at = now() where id = p_contratacao;
end $$;

-- Abertura pelo setor de Projetos ----------------------------------------------------------------------------------
-- p_etapas: [{"etapa": "EP", "percentual": 10}, ...] (soma 100; "Aceite" só quando o aceite é parcela paga).
-- p_disciplinas: [{"projeto": 5, "nome": "Estrutura", "preco_m2": 18, "tem_pl": false}]; sem área, "valor" no lugar do preço.
create function public.abrir_contratacao_projeto(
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
  if not app.tem_papel('contratos') then
    raise exception 'Só o setor de Projetos (perfil Contratos) abre contratação de projeto.' using errcode = '42501';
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
  perform app.liberar_etapas(v_id);
  return v_id;
end $$;

-- Parcela: em aberto, entregue (o projeto da etapa foi entregue) ou paga.
create function public.marcar_parcela_projeto(p_parcela uuid, p_situacao text, p_data date default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_p public.projeto_parcelas;
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_data date := coalesce(p_data, (now() at time zone 'America/Sao_Paulo')::date);
begin
  select * into v_p from public.projeto_parcelas where id = p_parcela;
  if not found then raise exception 'Parcela não encontrada.' using errcode = 'P0001'; end if;
  perform app.exigir_projeto(v_p.contratacao_id);
  if v_data > v_hoje or v_data < v_hoje - 3650 then raise exception 'Data inválida.' using errcode = 'P0001'; end if;
  if p_situacao = 'aberta' then
    update public.projeto_parcelas set entregue_em = null, paga_em = null where id = p_parcela;
  elsif p_situacao = 'entregue' then
    update public.projeto_parcelas set entregue_em = v_data, paga_em = null where id = p_parcela;
  elsif p_situacao = 'paga' then
    if v_p.valor = 0 then raise exception 'Parcela sem valor.' using errcode = 'P0001'; end if;
    update public.projeto_parcelas set entregue_em = least(coalesce(entregue_em, v_data), v_data), paga_em = v_data where id = p_parcela;
  else
    raise exception 'Situação inválida.' using errcode = 'P0001';
  end if;
end $$;

-- Mudança de área: recalcula as disciplinas por m² e registra o aditivo. Devolve a diferença.
create function public.alterar_area_projeto(p_contratacao uuid, p_area numeric, p_motivo text, p_descricao text default null) returns numeric
language plpgsql security definer set search_path = '' as $$
declare
  v_cp public.contratos_projeto;
  v_antes numeric;
  v_depois numeric;
  d record;
begin
  perform app.exigir_projeto(p_contratacao);
  select * into v_cp from public.contratos_projeto where contratacao_id = p_contratacao for update;
  if v_cp.area_m2 is null then raise exception 'Contrato de valor fechado: não tem área para mudar.' using errcode = 'P0001'; end if;
  if p_area is null or p_area <= 0 or p_area > 10000000 then raise exception 'Área inválida.' using errcode = 'P0001'; end if;
  if round(p_area, 2) = v_cp.area_m2 then raise exception 'A área nova é igual à atual.' using errcode = 'P0001'; end if;
  v_antes := app.projeto_total(p_contratacao);
  for d in select id, preco_m2 from public.projeto_disciplinas where contratacao_id = p_contratacao and preco_m2 is not null order by ordem loop
    perform app.projeto_redistribuir(d.id, app.projeto_base(d.id) + round((round(p_area, 2) - v_cp.area_m2) * d.preco_m2, 2));
  end loop;
  v_depois := app.projeto_total(p_contratacao);
  update public.contratos_projeto set area_m2 = round(p_area, 2) where id = v_cp.id;
  perform app.projeto_registrar_aditivo(p_contratacao, 'area', p_motivo, p_descricao, v_depois - v_antes, v_cp.area_m2, round(p_area, 2), null);
  return v_depois - v_antes;
end $$;

-- Reajuste (INCC): só as parcelas em aberto; o R$/m² também sobe. Devolve a diferença.
create function public.reajustar_projeto(p_contratacao uuid, p_percentual numeric, p_descricao text default null) returns numeric
language plpgsql security definer set search_path = '' as $$
declare
  v_antes numeric;
  v_depois numeric;
  v_fator numeric;
begin
  perform app.exigir_projeto(p_contratacao);
  if p_percentual is null or p_percentual = 0 or p_percentual not between -50 and 100 then
    raise exception 'Informe o %% do reajuste (entre -50 e 100, diferente de zero).' using errcode = 'P0001';
  end if;
  v_fator := 1 + p_percentual / 100;
  v_antes := app.projeto_total(p_contratacao);
  update public.projeto_parcelas set valor = round(valor * v_fator, 2) where contratacao_id = p_contratacao and entregue_em is null;
  update public.projeto_disciplinas set preco_m2 = round(preco_m2 * v_fator, 4) where contratacao_id = p_contratacao and preco_m2 is not null;
  v_depois := app.projeto_total(p_contratacao);
  if v_depois = v_antes then raise exception 'Não há parcela em aberto para reajustar.' using errcode = 'P0001'; end if;
  perform app.projeto_registrar_aditivo(p_contratacao, 'reajuste', 'Reajuste contratual (INCC)', p_descricao, v_depois - v_antes, null, null, p_percentual);
  return v_depois - v_antes;
end $$;

-- Aditivo de escopo (valor novo numa disciplina, parcela própria), de prazo ou outro (sem valor).
create function public.registrar_aditivo_projeto(
  p_contratacao uuid, p_tipo text, p_motivo text, p_descricao text, p_disciplina uuid default null, p_valor numeric default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_numero int;
begin
  perform app.exigir_projeto(p_contratacao);
  if p_tipo not in ('escopo', 'prazo', 'outro') then raise exception 'Tipo de aditivo inválido.' using errcode = 'P0001'; end if;
  if coalesce(p_valor, 0) < 0 or coalesce(p_valor, 0) > 1e11 then raise exception 'Valor inválido.' using errcode = 'P0001'; end if;
  if coalesce(p_valor, 0) > 0 then
    if p_tipo = 'prazo' then raise exception 'Aditivo de prazo não tem valor.' using errcode = 'P0001'; end if;
    if not exists (select 1 from public.projeto_disciplinas where id = p_disciplina and contratacao_id = p_contratacao) then
      raise exception 'Escolha a disciplina do aditivo.' using errcode = 'P0001';
    end if;
    v_numero := coalesce((select max(numero) from public.projeto_aditivos where contratacao_id = p_contratacao), 0) + 1;
    insert into public.projeto_parcelas (disciplina_id, contratacao_id, etapa, percentual, valor, origem, ordem)
    values (p_disciplina, p_contratacao, 'Aditivo ' || v_numero, 0, round(p_valor, 2), 'aditivo',
      coalesce((select max(ordem) from public.projeto_parcelas where disciplina_id = p_disciplina), 0) + 1);
  end if;
  perform app.projeto_registrar_aditivo(p_contratacao, p_tipo, p_motivo, p_descricao, round(coalesce(p_valor, 0), 2), null, null, null);
end $$;

-- Lista da obra: marcar um projeto-padrão como "não se aplica", "fechado sem contrato" ou voltar para "falta contratar".
create function public.marcar_projeto_obra(
  p_obra uuid, p_numero smallint, p_situacao text,
  p_fornecedor text default null, p_valor numeric default null, p_data date default null, p_pago boolean default false, p_observacao text default null
) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not app.tem_papel('contratos') then raise exception 'Só o setor de Projetos (perfil Contratos) altera a lista de projetos.' using errcode = '42501'; end if;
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

-- Avisos: no fluxo 4 a liberação é "contrato de projeto ativo" e vai para o setor de Projetos (não para a obra).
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
      array(select u.id from public.usuario_papeis up join public.usuarios u on u.id = up.usuario_id and u.ativo and u.tipo = 'interno' where up.papel = 'contratos'),
      'liberada', v_c.codigo || ': contrato de projeto ativo', null, v_c.id, 'liberada:' || v_c.id);
  elsif new.situacao in ('concluida', 'pulada') and v_chave = 'liberacao' then
    perform app.avisar(
      array(select u.id from public.usuario_obras uo join public.usuarios u on u.id = uo.usuario_id and u.ativo and u.tipo = 'interno' where uo.obra_id = v_c.obra_id),
      'liberada', v_c.codigo || ': empresa liberada para a obra', null, v_c.id, 'liberada:' || v_c.id);
  end if;
  return null;
end $$;
revoke all on function app.avisar_mudanca_etapa() from public, anon, authenticated;

-- Permissões das funções --------------------------------------------------------------------------------------------
revoke all on function app.projeto_redistribuir(uuid, numeric), app.projeto_base(uuid), app.projeto_total(uuid), app.exigir_projeto(uuid),
  app.projeto_registrar_aditivo(uuid, text, text, text, numeric, numeric, numeric, numeric) from public, anon, authenticated;
do $$
declare f text;
begin
  foreach f in array array[
    'public.abrir_contratacao_projeto(uuid, text, text, text, text, numeric, text, jsonb, jsonb)',
    'public.marcar_parcela_projeto(uuid, text, date)',
    'public.alterar_area_projeto(uuid, numeric, text, text)',
    'public.reajustar_projeto(uuid, numeric, text)',
    'public.registrar_aditivo_projeto(uuid, text, text, text, uuid, numeric)',
    'public.marcar_projeto_obra(uuid, smallint, text, text, numeric, date, boolean, text)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

-- Cancelar: além do administrador e do coordenador da obra, o setor de Projetos cancela as contratações de projeto (fluxo 4).
create or replace function public.cancelar_contratacao(p_contratacao uuid, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_obra uuid := (select obra_id from public.contratacoes where id = p_contratacao);
  v_projeto boolean := exists (select 1 from public.contratacoes where id = p_contratacao and fluxo_versao = 4);
begin
  if not (app.admin_verificado()
          or (v_obra is not null and not v_projeto and app.pode_agir_como('coordenador_obra', v_obra))
          or (v_projeto and app.tem_papel('contratos'))) then
    raise exception 'Só o administrador ou o coordenador da obra cancela contratação.' using errcode = '42501';
  end if;
  if length(btrim(coalesce(p_motivo, ''))) < 5 then raise exception 'Escreva o motivo do cancelamento.' using errcode = 'P0001'; end if;
  update public.contratacoes set situacao = 'cancelada', cancelamento_motivo = btrim(p_motivo)
  where id = p_contratacao and situacao = 'em_andamento';
  if not found then raise exception 'Contratação não encontrada ou já encerrada.' using errcode = 'P0001'; end if;
end $$;
