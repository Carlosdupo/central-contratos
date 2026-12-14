-- migration: 20261214130000_parcelas_editaveis.sql
-- Parcelas com nome livre na abertura (ex.: arquitetônico em 8 parcelas) e a marca "pl" de cada parcela.
begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

insert into auth.users (id, email, raw_user_meta_data) values ('00000000-0000-0000-0000-000000000be1', 'projetos-parcelas@teste.local', '{}');
insert into public.usuario_papeis (usuario_id, papel) values ('00000000-0000-0000-0000-000000000be1', 'projetos');
insert into public.obras (id, codigo, nome, cidade, uf) values ('00000000-0000-0000-0000-000000000baa', 'OBR-BA', 'Obra BA', 'Chapecó', 'SC');
create temp table ids (nome text primary key, id uuid);
grant all on ids to authenticated;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000000be1", "role": "authenticated", "aal": "aal1"}', true);

-- Arquitetônico: 8 parcelas de 12,5% como na proposta (R$ 510.000 fechado); 2 delas do projeto legal, sem "PL" no nome.
insert into ids select 'arq', public.abrir_contratacao_projeto('00000000-0000-0000-0000-000000000baa', 'Projeto arquitetônico', 'Escritório A', null, 'orcamento_unico', null, 'marco',
  '[{"etapa":"Contratação / Aceite","percentual":12.5,"pl":false},{"etapa":"30 dias da contratação","percentual":12.5,"pl":false},
    {"etapa":"Entrega do Estudo Preliminar","percentual":12.5,"pl":false},{"etapa":"Aprovação do Estudo Preliminar","percentual":12.5,"pl":false},
    {"etapa":"Protocolo na Prefeitura","percentual":12.5,"pl":true},{"etapa":"Entrega do Anteprojeto do tipo","percentual":12.5,"pl":false},
    {"etapa":"Entrega do Anteprojeto do embasamento","percentual":12.5,"pl":false},{"etapa":"Aprovação na Prefeitura","percentual":12.5,"pl":true}]',
  '[{"projeto":1,"nome":"Arquitetônico","valor":510000,"tem_pl":true},{"projeto":37,"nome":"Paisagismo","valor":40000,"tem_pl":false}]');

create temp view parc as
  select d.nome as disc, p.etapa, p.percentual, p.valor, p.ordem
  from public.projeto_parcelas p join public.projeto_disciplinas d on d.id = p.disciplina_id
  where p.contratacao_id = (select id from ids where nome = 'arq');
grant select on parc to authenticated;

select is((select count(*)::int from parc where disc = 'Arquitetônico'), 8, 'Arquitetônico fica com as 8 parcelas da proposta');
select is((select string_agg(distinct valor::text, ',') from parc where disc = 'Arquitetônico'), '63750.00', 'Cada parcela vale R$ 63.750');
select is((select etapa from parc where disc = 'Arquitetônico' and ordem = 5), 'Protocolo na Prefeitura', 'O nome livre é gravado na ordem da proposta');
select is((select count(*)::int from parc where disc = 'Paisagismo'), 6, 'Paisagismo (sem projeto legal) não recebe as 2 parcelas marcadas PL');
select is((select percentual from parc where disc = 'Paisagismo' order by ordem desc limit 1), 37.5::numeric, 'O % das parcelas PL vai para a última parcela (não há PR)');

-- Sem a marca "pl", vale a regra antiga pelo nome.
insert into ids select 'antigo', public.abrir_contratacao_projeto('00000000-0000-0000-0000-000000000baa', 'Complementares', 'Escritório B', null, 'orcamento_unico', null, 'marco',
  '[{"etapa":"EP","percentual":50},{"etapa":"PL protocolo","percentual":20},{"etapa":"PR","percentual":30}]',
  '[{"projeto":16,"nome":"Telecom","valor":1000,"tem_pl":false}]');
select is((select string_agg(p.etapa || ':' || p.percentual::text, ' ' order by p.ordem) from public.projeto_parcelas p where p.contratacao_id = (select id from ids where nome = 'antigo')),
  'EP:50.000 PR:50.000', 'Sem a marca, "PL protocolo" continua sendo do projeto legal pelo nome');

select * from finish();
rollback;
