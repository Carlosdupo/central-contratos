-- migration: 20261210121000_trilha_projetos_perfil.sql
-- Trilha de Projetos (fluxo 4): abertura pelo perfil Projetos, aprovação da direção pulada até a Clicksign, parcelas, mudança de área, INCC e aditivos.
begin;
create extension if not exists pgtap with schema extensions;
select plan(36);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000009c1', 'coordproj@teste.local', '{}'),
  ('00000000-0000-0000-0000-0000000009c2', 'coordoutra@teste.local', '{}'),
  ('00000000-0000-0000-0000-0000000009e1', 'projetos@teste.local', '{}'),
  ('00000000-0000-0000-0000-0000000009d1', 'direcao@teste.local', '{}'),
  ('00000000-0000-0000-0000-0000000009f1', 'contratos@teste.local', '{}');
insert into public.usuario_papeis (usuario_id, papel) values
  ('00000000-0000-0000-0000-0000000009c1', 'coordenador_obra'),
  ('00000000-0000-0000-0000-0000000009c2', 'coordenador_obra'),
  ('00000000-0000-0000-0000-0000000009e1', 'projetos'),
  ('00000000-0000-0000-0000-0000000009d1', 'direcao'),
  ('00000000-0000-0000-0000-0000000009f1', 'contratos');
insert into public.obras (id, codigo, nome, cidade, uf) values
  ('00000000-0000-0000-0000-0000000009aa', 'OBR-9A', 'Obra 9A', 'Chapecó', 'SC'),
  ('00000000-0000-0000-0000-0000000009ab', 'OBR-9B', 'Obra 9B', 'Chapecó', 'SC');
insert into public.usuario_obras (usuario_id, obra_id) values
  ('00000000-0000-0000-0000-0000000009c1', '00000000-0000-0000-0000-0000000009aa'),
  ('00000000-0000-0000-0000-0000000009c2', '00000000-0000-0000-0000-0000000009ab');
create temp table ids (nome text primary key, id uuid);
grant all on ids to authenticated;
create temp table etapas_modelo as select '[{"etapa":"EP","percentual":10},{"etapa":"AP","percentual":15},{"etapa":"PL protocolo","percentual":7.5},{"etapa":"PL aprovação","percentual":7.5},{"etapa":"PR","percentual":25},{"etapa":"EX","percentual":35}]'::jsonb as e;
grant all on etapas_modelo to authenticated;
create temp view parc as
  select d.nome || ' ' || p.etapa as k, p.id, p.valor, p.percentual
  from public.projeto_parcelas p join public.projeto_disciplinas d on d.id = p.disciplina_id
  where p.contratacao_id = (select id from ids where nome = 'p');
grant select on parc to authenticated;

select is((select count(*)::int from public.projetos_padrao), 31, 'Lista-padrão: 30 projetos do ConstruManager + ATP de estrutura');
select is((select count(*)::int from public.etapas_fluxo where versao = 4), 5, 'Fluxo 4 tem 5 etapas');

set local role authenticated;
-- O coordenador da obra não abre contratação de projeto
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000009c1", "role": "authenticated", "aal": "aal1"}', true);
select throws_ok($$ select public.abrir_contratacao_projeto('00000000-0000-0000-0000-0000000009aa', 'Complementares', 'Fornecedor X', null, 'orcamento_unico', 1000, 'marco',
  (select e from etapas_modelo), '[{"projeto":15,"nome":"Elétrica","preco_m2":2.7,"tem_pl":true}]') $$, '42501', null, 'Coordenador não abre contratação de projeto');

-- O setor de Projetos (perfil Projetos) abre
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000009e1", "role": "authenticated", "aal": "aal1"}', true);
select throws_ok($$ select public.abrir_contratacao_projeto('00000000-0000-0000-0000-0000000009aa', 'Complementares', 'Fornecedor X', null, 'orcamento_unico', 1000, 'marco',
  '[{"etapa":"EP","percentual":10},{"etapa":"EX","percentual":80}]', '[{"projeto":15,"nome":"Elétrica","preco_m2":2.7,"tem_pl":true}]') $$,
  'P0001', 'Os % das etapas somam 90; precisam somar 100.', 'Os % precisam somar 100');
select throws_ok($$ select public.abrir_contratacao_projeto('00000000-0000-0000-0000-0000000009aa', 'Complementares', 'Fornecedor X', null, 'orcamento_unico', 1000, 'parcela',
  (select e from etapas_modelo), '[{"projeto":15,"nome":"Elétrica","preco_m2":2.7,"tem_pl":true}]') $$,
  'P0001', null, 'Aceite como parcela exige a etapa Aceite');
insert into ids select 'p', public.abrir_contratacao_projeto('00000000-0000-0000-0000-0000000009aa', 'Projetos complementares', 'Fornecedor X', '11222333000181', 'orcamento_unico', 1000, 'marco',
  (select e from etapas_modelo),
  '[{"projeto":15,"nome":"Elétrica","preco_m2":2.7,"tem_pl":true},{"projeto":16,"nome":"Telecom","preco_m2":1.8,"tem_pl":false}]');

select is((select fluxo_versao from public.contratacoes where id = (select id from ids where nome = 'p')), 4, 'Contratação de projeto entra no fluxo 4');
select is((select string_agg(etapa || ':' || situacao, ' ' order by etapa) from public.contratacao_etapas where contratacao_id = (select id from ids where nome = 'p')),
  '1:concluida 5:pulada 7:em_andamento 9:pendente 12:pendente', 'A abertura conclui a etapa 1, pula a aprovação da direção e o contrato no Sienge começa');
select is((select valor_negociado from public.contratacoes where id = (select id from ids where nome = 'p')), 4500.00::numeric, 'Valor = área × R$/m² de cada disciplina');
select is((select string_agg(valor::text, ' ' order by k) from parc where k like 'Elétrica%'), '405.00 270.00 945.00 202.50 202.50 675.00', 'Elétrica: parcelas pelos % do modelo');
select is((select count(*)::int from parc where k like 'Telecom%'), 4, 'Telecom sem projeto legal: sem as parcelas do PL');
select is((select percentual || ' ' || valor from parc where k = 'Telecom PR'), '40.000 720.00', 'Sem PL: os 15% do PL vão para o PR');

-- Até a Clicksign a direção não aprova; o perfil Contratos (Pamela) não entra na trilha de Projetos
select is((select situacao::text from public.contratacao_etapas where contratacao_id = (select id from ids where nome = 'p') and etapa = 5), 'pulada', 'A aprovação da direção fica pulada até a Clicksign');
select lives_ok(format($$ select public.marcar_item(%L, 7::smallint, 1::smallint, true) $$, (select id from ids where nome = 'p')), 'Projetos marca o item do contrato no Sienge');
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000009f1", "role": "authenticated", "aal": "aal1"}', true);
select throws_ok($$ select public.abrir_contratacao_projeto('00000000-0000-0000-0000-0000000009aa', 'Complementares', 'Fornecedor X', null, 'orcamento_unico', 1000, 'marco',
  (select e from etapas_modelo), '[{"projeto":15,"nome":"Elétrica","preco_m2":2.7,"tem_pl":true}]') $$, '42501', null, 'Perfil Contratos não abre contratação de projeto');
select throws_ok(format($$ select public.marcar_parcela_projeto(%L, 'paga') $$, (select id from parc where k = 'Elétrica EP')), '42501', null, 'Perfil Contratos não marca pagamento');
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000009d1", "role": "authenticated", "aal": "aal1"}', true);
select throws_ok(format($$ select public.marcar_parcela_projeto(%L, 'paga') $$, (select id from parc where k = 'Elétrica EP')), '42501', null, 'A direção não marca pagamento');

-- Parcelas: entregue e paga
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000009e1", "role": "authenticated", "aal": "aal1"}', true);
select lives_ok(format($$ select public.marcar_parcela_projeto(%L, 'paga') $$, (select id from parc where k = 'Elétrica EP')), 'Projetos marca a parcela como paga');
select lives_ok(format($$ select public.marcar_parcela_projeto(%L, 'entregue') $$, (select id from parc where k = 'Elétrica AP')), 'Projetos marca a parcela como entregue');
select throws_ok(format($$ select public.marcar_parcela_projeto(%L, 'paga', current_date + 5) $$, (select id from parc where k = 'Elétrica PR')), 'P0001', 'Data inválida.', 'Pagamento com data futura é recusado');

-- Mudança de área: entregue e paga ficam pelo valor antigo; o resto se divide pelos %.
select is(public.alterar_area_projeto((select id from ids where nome = 'p'), 1200, 'Mudança de área do empreendimento'), 900.00::numeric, 'Área 1.000 → 1.200: diferença de R$ 900');
select is((select string_agg(valor::text, ' ' order by k) from parc where k like 'Elétrica%'), '405.00 270.00 1197.00 256.50 256.50 855.00', 'Elétrica: EP e AP não mudam, o resto se redistribui');
select is((select string_agg(valor::text, ' ' order by k) from parc where k like 'Telecom%'), '324.00 216.00 756.00 864.00', 'Telecom: tudo em aberto, recalculado');
select is((select numero || ' ' || tipo || ' ' || valor || ' ' || area_anterior || '→' || area_nova from public.projeto_aditivos where contratacao_id = (select id from ids where nome = 'p')),
  '1 area 900.00 1000.00→1200.00', 'A mudança de área vira o aditivo 1, com a área antes e depois');
select throws_ok(format($$ select public.alterar_area_projeto(%L, 10, 'Mudança de área do empreendimento') $$, (select id from ids where nome = 'p')),
  'P0001', null, 'Área que deixaria parcela negativa é recusada');

-- Reajuste INCC: só as parcelas em aberto
select is(public.reajustar_projeto((select id from ids where nome = 'p'), 10), 472.50::numeric, 'INCC 10% sobre o que está em aberto');
select is((select valor from parc where k = 'Elétrica EP'), 270.00::numeric, 'Parcela paga não é reajustada');
select is((select preco_m2 from public.projeto_disciplinas where contratacao_id = (select id from ids where nome = 'p') and nome = 'Elétrica'), 2.9700::numeric, 'O R$/m² também é reajustado');

-- Aditivo de escopo: parcela própria, fora da redistribuição
select lives_ok(format($$ select public.registrar_aditivo_projeto(%L, 'escopo', 'Inclusão de disciplina ou serviço', 'Cabeamento extra', %L, 500) $$,
  (select id from ids where nome = 'p'), (select id from public.projeto_disciplinas where contratacao_id = (select id from ids where nome = 'p') and nome = 'Telecom')), 'Aditivo de escopo com valor');
select is((select valor_negociado from public.contratacoes where id = (select id from ids where nome = 'p')), 6372.50::numeric, 'Valor atual = original + aditivos');
select is((select sum(valor) from public.projeto_aditivos where contratacao_id = (select id from ids where nome = 'p')), 1872.50::numeric, 'Soma dos aditivos');

-- Lista da obra
select lives_ok($$ select public.marcar_projeto_obra('00000000-0000-0000-0000-0000000009aa', 3::smallint, 'sem_contrato', 'Sondagens Ltda', 3200, current_date, true) $$, 'Fechado sem contrato');
select lives_ok($$ select public.marcar_projeto_obra('00000000-0000-0000-0000-0000000009aa', 14::smallint, 'nao_se_aplica') $$, 'Não se aplica');

-- Leitura: o coordenador da obra vê; o de outra obra não
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000009c1", "role": "authenticated", "aal": "aal1"}', true);
select is((select count(*)::int from public.projeto_parcelas where contratacao_id = (select id from ids where nome = 'p')), 11, 'O coordenador da obra vê as parcelas');
select throws_ok($$ select public.marcar_projeto_obra('00000000-0000-0000-0000-0000000009aa', 3::smallint, 'falta') $$, '42501', null, 'O coordenador não altera a lista de projetos');
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000009c2", "role": "authenticated", "aal": "aal1"}', true);
select is((select count(*)::int from public.projeto_parcelas where contratacao_id = (select id from ids where nome = 'p')), 0, 'Coordenador de outra obra não vê');

-- Projetos cancela a contratação de projeto
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000009e1", "role": "authenticated", "aal": "aal1"}', true);
select lives_ok(format($$ select public.cancelar_contratacao(%L, 'Teste de cancelamento') $$, (select id from ids where nome = 'p')), 'Projetos cancela a contratação de projeto');

select * from finish();
rollback;
